// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {MLDSA} from "./vendor/MLDSA.sol";
import {ML_DSA_44} from "./vendor/IMLDSAVerifier.sol";

interface IERC20Min {
    function balanceOf(address) external view returns (uint256);
}

/// @title PRISM Bridge (v1)
/// @notice Moves PRISM 1:1 between Robinhood Chain and PRISM Chain.
///         In:  `lock` holds PRISM here and emits `Locked`. The PRISM Chain validators
///              read the event and mint the same amount on PRISM Chain.
///         Out: a burn on PRISM Chain is signed by the validators with ML-DSA-44.
///              `release` pays out here only when at least 3 of the 4 validator
///              signatures check out on chain, once per exit, within a 24-hour limit.
///         The owner can only pause, unpause and set the daily limits.
///         The owner cannot move locked PRISM; only validator-signed releases can.
contract PrismBridge {
    bytes32 private constant DOMAIN = keccak256("PRISM_BRIDGE_V1");
    uint256 private constant WINDOW = 1 days;
    uint256 public constant THRESHOLD = 3;
    uint256 public constant VALIDATORS = 4;

    address public immutable token;
    address public immutable owner;
    uint256 public immutable minLock;
    bytes32 public immutable key0;
    bytes32 public immutable key1;
    bytes32 public immutable key2;
    bytes32 public immutable key3;

    bool public paused;
    uint256 public lockCount;                      // id of the next lock
    mapping(bytes32 => bool) public released;      // exit id => paid

    uint256 public releaseLimit;                   // max out per 24 hours
    uint256 public releasedInWindow;
    uint256 public releaseWindowStart;
    uint256 public lockLimit;                      // max in per 24 hours
    uint256 public lockedInWindow;
    uint256 public lockWindowStart;

    event Locked(uint256 indexed id, address indexed from, address indexed prismTo, uint256 amount);
    event Released(bytes32 indexed exitId, address indexed to, uint256 amount);
    event Paused(bool paused);
    event LimitsSet(uint256 lockLimit, uint256 releaseLimit);

    error NotOwner();
    error IsPaused();
    error ZeroAddress();
    error TooSmall();
    error OverLimit();
    error AlreadyReleased();
    error BadSigners();
    error BadKey();
    error BadSignature();
    error TransferFailed();

    constructor(address token_, bytes32[4] memory keys, uint256 minLock_, uint256 lockLimit_, uint256 releaseLimit_) {
        if (token_ == address(0)) revert ZeroAddress();
        for (uint256 i; i < 4; i++) {
            if (keys[i] == bytes32(0)) revert BadKey();
            for (uint256 j; j < i; j++) if (keys[i] == keys[j]) revert BadKey();
        }
        token = token_;
        owner = msg.sender;
        minLock = minLock_;
        (key0, key1, key2, key3) = (keys[0], keys[1], keys[2], keys[3]);
        lockLimit = lockLimit_;
        releaseLimit = releaseLimit_;
        emit LimitsSet(lockLimit_, releaseLimit_);
    }

    // ---------------- in: Robinhood Chain -> PRISM Chain ----------------

    /// @notice Lock `amount` PRISM here; the same amount arrives at `prismTo` on PRISM Chain.
    ///         Approve exactly `amount` for this contract first.
    function lock(uint256 amount, address prismTo) external {
        if (paused) revert IsPaused();
        if (prismTo == address(0)) revert ZeroAddress();
        if (amount < minLock || amount == 0) revert TooSmall();
        uint256 before = IERC20Min(token).balanceOf(address(this));
        _call(abi.encodeWithSelector(0x23b872dd, msg.sender, address(this), amount)); // transferFrom
        uint256 got = IERC20Min(token).balanceOf(address(this)) - before;
        if (got != amount) revert TransferFailed();
        _spend(false, amount);
        uint256 id = lockCount++;
        emit Locked(id, msg.sender, prismTo, amount);
    }

    // ---------------- out: PRISM Chain -> Robinhood Chain ----------------

    /// @notice The 32-byte digest the validators sign for an exit.
    function digest(address to, uint256 amount, bytes32 exitId) public view returns (bytes32) {
        return keccak256(abi.encode(DOMAIN, block.chainid, address(this), to, amount, exitId));
    }

    /// @notice Pay out an exit. Anyone may send it; the signatures fix who gets paid.
    /// @param idx three distinct validator indexes, strictly increasing (0..3)
    /// @param pks the matching ML-DSA-44 public keys (1312 bytes each)
    /// @param sigs the matching signatures of `digest(to, amount, exitId)`
    function release(
        address to,
        uint256 amount,
        bytes32 exitId,
        uint8[] calldata idx,
        bytes[] calldata pks,
        bytes[] calldata sigs
    ) external {
        if (paused) revert IsPaused();
        if (to == address(0)) revert ZeroAddress();
        if (amount == 0) revert TooSmall();
        if (released[exitId]) revert AlreadyReleased();
        if (idx.length != THRESHOLD || pks.length != THRESHOLD || sigs.length != THRESHOLD) revert BadSigners();
        bytes memory d = abi.encodePacked(digest(to, amount, exitId));
        for (uint256 i; i < THRESHOLD; i++) {
            if (idx[i] >= VALIDATORS || (i > 0 && idx[i] <= idx[i - 1])) revert BadSigners();
            if (keccak256(pks[i]) != keyOf(idx[i])) revert BadKey();
            if (!MLDSA.verify(ML_DSA_44, pks[i], d, sigs[i])) revert BadSignature();
        }
        released[exitId] = true;
        _spend(true, amount);
        emit Released(exitId, to, amount);
        _call(abi.encodeWithSelector(0xa9059cbb, to, amount)); // transfer
    }

    function keyOf(uint256 i) public view returns (bytes32) {
        if (i == 0) return key0;
        if (i == 1) return key1;
        if (i == 2) return key2;
        if (i == 3) return key3;
        revert BadSigners();
    }

    /// @notice What can still move in each direction in the current 24-hour window.
    function remaining() external view returns (uint256 lockLeft, uint256 releaseLeft) {
        uint256 l = block.timestamp >= lockWindowStart + WINDOW ? 0 : lockedInWindow;
        uint256 r = block.timestamp >= releaseWindowStart + WINDOW ? 0 : releasedInWindow;
        lockLeft = l >= lockLimit ? 0 : lockLimit - l;
        releaseLeft = r >= releaseLimit ? 0 : releaseLimit - r;
    }

    // ---------------- owner: pause and limits only ----------------

    function setPaused(bool p) external {
        if (msg.sender != owner) revert NotOwner();
        paused = p;
        emit Paused(p);
    }

    function setLimits(uint256 lockLimit_, uint256 releaseLimit_) external {
        if (msg.sender != owner) revert NotOwner();
        lockLimit = lockLimit_;
        releaseLimit = releaseLimit_;
        emit LimitsSet(lockLimit_, releaseLimit_);
    }

    // ---------------- internal ----------------

    function _spend(bool out, uint256 amount) private {
        if (out) {
            if (block.timestamp >= releaseWindowStart + WINDOW) { releaseWindowStart = block.timestamp; releasedInWindow = 0; }
            uint256 n = releasedInWindow + amount;
            if (n > releaseLimit) revert OverLimit();
            releasedInWindow = n;
        } else {
            if (block.timestamp >= lockWindowStart + WINDOW) { lockWindowStart = block.timestamp; lockedInWindow = 0; }
            uint256 n = lockedInWindow + amount;
            if (n > lockLimit) revert OverLimit();
            lockedInWindow = n;
        }
    }

    function _call(bytes memory data) private {
        (bool ok, bytes memory ret) = token.call(data);
        if (!ok || (ret.length != 0 && !abi.decode(ret, (bool)))) revert TransferFailed();
    }
}
