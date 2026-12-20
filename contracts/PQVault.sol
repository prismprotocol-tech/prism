// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {MLDSA} from "./vendor/MLDSA.sol";
import {ML_DSA_44} from "./vendor/IMLDSAVerifier.sol";

/// @title PRISM Vault (v1, beta)
/// @notice Funds leave only when BOTH keys agree:
///         1. the owner wallet sends the transaction, and
///         2. the vault key signs the exact action with ML-DSA-44 (FIPS 204),
///            checked on chain.
///         Every action has a nonce, a deadline, and a per-token 24-hour limit.
contract PQVault {
    bytes32 private constant DOMAIN = keccak256("PRISM_VAULT_V1");
    uint8 private constant OP_WITHDRAW = 1;
    uint8 private constant OP_SET_LIMIT = 2;
    uint8 private constant OP_ROTATE_KEY = 3;
    uint256 private constant WINDOW = 1 days;

    address public immutable owner;
    bytes32 public keyHash;      // keccak256 of the ML-DSA-44 public key (1312 bytes)
    uint256 public nonce;        // increases by one on every signed action

    mapping(address => uint256) public dailyLimit;   // token => max per window (0 = blocked). address(0) = ETH
    mapping(address => uint256) public spentInWindow;
    mapping(address => uint256) public windowStart;

    event Deposit(address indexed from, uint256 amount);
    event Withdraw(address indexed token, address indexed to, uint256 amount, uint256 nonce);
    event LimitSet(address indexed token, uint256 limit, uint256 nonce);
    event KeyRotated(bytes32 newKeyHash, uint256 nonce);

    error NotOwner();
    error Expired();
    error BadKey();
    error BadSignature();
    error OverLimit();
    error TransferFailed();
    error ZeroAddress();

    constructor(bytes32 keyHash_, uint256 ethDailyLimit) {
        if (keyHash_ == bytes32(0)) revert BadKey();
        owner = msg.sender;
        keyHash = keyHash_;
        dailyLimit[address(0)] = ethDailyLimit;
        emit LimitSet(address(0), ethDailyLimit, 0);
    }

    receive() external payable {
        emit Deposit(msg.sender, msg.value);
    }

    /// @notice The 32-byte digest the vault key must sign for an action.
    function digest(uint8 op, address token, address to, uint256 amount, bytes32 extra, uint256 deadline, uint256 n)
        public
        view
        returns (bytes32)
    {
        return keccak256(abi.encode(DOMAIN, block.chainid, address(this), op, token, to, amount, extra, deadline, n));
    }

    function withdraw(address token, address to, uint256 amount, uint256 deadline, bytes calldata pk, bytes calldata sig)
        external
    {
        if (to == address(0)) revert ZeroAddress();
        _auth(OP_WITHDRAW, token, to, amount, bytes32(0), deadline, pk, sig);
        _spend(token, amount);
        emit Withdraw(token, to, amount, nonce - 1);
        if (token == address(0)) {
            (bool ok,) = to.call{value: amount}("");
            if (!ok) revert TransferFailed();
        } else {
            (bool ok, bytes memory ret) = token.call(abi.encodeWithSelector(0xa9059cbb, to, amount));
            if (!ok || (ret.length != 0 && !abi.decode(ret, (bool)))) revert TransferFailed();
        }
    }

    function setLimit(address token, uint256 limit, uint256 deadline, bytes calldata pk, bytes calldata sig) external {
        _auth(OP_SET_LIMIT, token, address(0), limit, bytes32(0), deadline, pk, sig);
        dailyLimit[token] = limit;
        emit LimitSet(token, limit, nonce - 1);
    }

    function rotateKey(bytes32 newKeyHash, uint256 deadline, bytes calldata pk, bytes calldata sig) external {
        if (newKeyHash == bytes32(0)) revert BadKey();
        _auth(OP_ROTATE_KEY, address(0), address(0), 0, newKeyHash, deadline, pk, sig);
        keyHash = newKeyHash;
        emit KeyRotated(newKeyHash, nonce - 1);
    }

    /// @notice How much of `token` can still leave in the current 24-hour window.
    function remaining(address token) external view returns (uint256) {
        uint256 spent = block.timestamp >= windowStart[token] + WINDOW ? 0 : spentInWindow[token];
        uint256 lim = dailyLimit[token];
        return spent >= lim ? 0 : lim - spent;
    }

    function _auth(
        uint8 op,
        address token,
        address to,
        uint256 amount,
        bytes32 extra,
        uint256 deadline,
        bytes calldata pk,
        bytes calldata sig
    ) private {
        if (msg.sender != owner) revert NotOwner();
        if (block.timestamp > deadline) revert Expired();
        if (keccak256(pk) != keyHash) revert BadKey();
        bytes32 d = digest(op, token, to, amount, extra, deadline, nonce);
        if (!MLDSA.verify(ML_DSA_44, pk, abi.encodePacked(d), sig)) revert BadSignature();
        unchecked { nonce++; }
    }

    function _spend(address token, uint256 amount) private {
        if (block.timestamp >= windowStart[token] + WINDOW) {
            windowStart[token] = block.timestamp;
            spentInWindow[token] = 0;
        }
        uint256 next = spentInWindow[token] + amount;
        if (next > dailyLimit[token]) revert OverLimit();
        spentInWindow[token] = next;
    }
}
