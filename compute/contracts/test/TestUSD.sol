// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;
/// Testnet-only dollar token (6 decimals) for trying PRISM compute. No value.
/// Anyone can take 50 tUSD once per 24 hours from `faucet`.
contract TestUSD {
    string public constant name = "PRISM Test Dollar";
    string public constant symbol = "tUSD";
    uint8 public constant decimals = 6;
    uint256 public totalSupply;
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    mapping(address => uint256) public lastFaucet;
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
    function faucet() external {
        require(block.timestamp >= lastFaucet[msg.sender] + 1 days, "once per 24 hours");
        lastFaucet[msg.sender] = block.timestamp;
        totalSupply += 50e6; balanceOf[msg.sender] += 50e6; emit Transfer(address(0), msg.sender, 50e6);
    }
    function transfer(address to, uint256 v) external returns (bool) { _move(msg.sender, to, v); return true; }
    function approve(address s, uint256 v) external returns (bool) { allowance[msg.sender][s] = v; emit Approval(msg.sender, s, v); return true; }
    function transferFrom(address f, address to, uint256 v) external returns (bool) { allowance[f][msg.sender] -= v; _move(f, to, v); return true; }
    function _move(address f, address to, uint256 v) private { balanceOf[f] -= v; balanceOf[to] += v; emit Transfer(f, to, v); }
}
