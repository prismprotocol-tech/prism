// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

// A tiny example contract. Compiled with solc 0.8.28, evmVersion cancun.
contract Counter {
    uint256 public count;
    address public owner;
    event Bumped(address indexed by, uint256 count);

    constructor(uint256 start) { count = start; owner = msg.sender; }

    function bump() external { count += 1; emit Bumped(msg.sender, count); }
}
