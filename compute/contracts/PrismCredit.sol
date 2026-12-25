// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

interface IERC20Pay {
    function transferFrom(address from, address to, uint256 value) external returns (bool);
}

/// @title PRISM Compute Credit
/// @notice One credit pays for one cent of compute: 100 credits = 1 USD, fixed.
///         Credits are minted only by `buy`, when the stablecoin is paid in, in the
///         same transaction. Nobody can mint credits any other way, and there is no
///         owner. Credits are spent on GPU time through the compute escrow, which
///         burns the minutes actually used. Credits cannot be sold back for USD.
contract PrismCredit {
    string public constant name = "PRISM Compute Credit";
    string public constant symbol = "PCR";
    uint8 public constant decimals = 18;
    uint256 public constant CREDITS_PER_USD = 100;

    address public immutable stable;      // USD stablecoin accepted for credits
    address public immutable treasury;    // receives the stablecoin (pays the GPU providers)
    uint256 private immutable scale;      // stable units -> credit units

    uint256 public totalSupply;
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
    event Bought(address indexed buyer, address indexed to, uint256 paid, uint256 credits);

    error ZeroAddress();
    error ZeroAmount();
    error TransferFailed();

    constructor(address stable_, uint8 stableDecimals, address treasury_) {
        if (stable_ == address(0) || treasury_ == address(0)) revert ZeroAddress();
        require(stableDecimals <= 18, "decimals");
        stable = stable_;
        treasury = treasury_;
        scale = CREDITS_PER_USD * 10 ** (18 - stableDecimals);
    }

    /// @notice Pay `paid` stablecoin units, get credits at the fixed price.
    function buy(uint256 paid, address to) external returns (uint256 credits) {
        if (to == address(0)) revert ZeroAddress();
        if (paid == 0) revert ZeroAmount();
        credits = paid * scale;
        if (!IERC20Pay(stable).transferFrom(msg.sender, treasury, paid)) revert TransferFailed();
        totalSupply += credits;
        balanceOf[to] += credits;
        emit Transfer(address(0), to, credits);
        emit Bought(msg.sender, to, paid, credits);
    }

    /// @notice How many credits `paid` stablecoin units buy.
    function quote(uint256 paid) external view returns (uint256) { return paid * scale; }

    function burn(uint256 value) external {
        balanceOf[msg.sender] -= value;
        totalSupply -= value;
        emit Transfer(msg.sender, address(0), value);
    }

    function transfer(address to, uint256 value) external returns (bool) { _move(msg.sender, to, value); return true; }

    function approve(address spender, uint256 value) external returns (bool) {
        allowance[msg.sender][spender] = value;
        emit Approval(msg.sender, spender, value);
        return true;
    }

    function transferFrom(address from, address to, uint256 value) external returns (bool) {
        allowance[from][msg.sender] -= value;
        _move(from, to, value);
        return true;
    }

    function _move(address from, address to, uint256 value) private {
        if (to == address(0)) revert ZeroAddress();
        balanceOf[from] -= value;
        balanceOf[to] += value;
        emit Transfer(from, to, value);
    }
}
