// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;
/// Testnet-only stand-in for tokenized NVDA, for trying PRISM staking. No value. Exact allowances only.
/// Anyone can take 10 tNVDA once per 24 hours from `faucet`.
contract TestNVDA {
    string public constant name = "Test NVDA (no value)";
    string public constant symbol = "tNVDA";
    uint8 public constant decimals = 18;
    uint256 public totalSupply;
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    mapping(address => uint256) public lastFaucet;
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
    constructor() { _mint(msg.sender, 1000e18); }
    function faucet() external {
        require(block.timestamp >= lastFaucet[msg.sender] + 1 days, "once per 24 hours");
        lastFaucet[msg.sender] = block.timestamp;
        _mint(msg.sender, 10e18);
    }
    function transfer(address to, uint256 v) external returns (bool) { _move(msg.sender, to, v); return true; }
    function approve(address s, uint256 v) external returns (bool) { allowance[msg.sender][s] = v; emit Approval(msg.sender, s, v); return true; }
    function transferFrom(address f, address to, uint256 v) external returns (bool) { allowance[f][msg.sender] -= v; _move(f, to, v); return true; }
    function _move(address f, address to, uint256 v) private { balanceOf[f] -= v; balanceOf[to] += v; emit Transfer(f, to, v); }
    function _mint(address to, uint256 v) private { totalSupply += v; balanceOf[to] += v; emit Transfer(address(0), to, v); }
}
