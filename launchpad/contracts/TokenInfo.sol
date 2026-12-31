// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

interface ILaunchpad {
    function launchOf(address token) external view returns (uint256);
    function launches(uint256 i) external view returns (address token, address quote, address pair, address creator, uint64 time);
}

/// Logo and links for tokens made on PRISM Launchpad. Only the wallet that launched a token can set them.
contract TokenInfo {
    ILaunchpad public immutable launchpad;
    struct Info { string logo; string website; string x; string telegram; uint64 updated; }
    mapping(address => Info) private info_;
    event InfoSet(address indexed token, address indexed creator);

    constructor(address launchpad_) { launchpad = ILaunchpad(launchpad_); }

    function creatorOf(address token) public view returns (address c) {
        uint256 i = launchpad.launchOf(token);
        require(i > 0, "not a launchpad token");
        (, , , c, ) = launchpad.launches(i - 1);
    }

    function setInfo(address token, string calldata logo, string calldata website, string calldata x, string calldata telegram) external {
        require(msg.sender == creatorOf(token), "only the token creator");
        require(bytes(logo).length <= 6000, "logo too big");
        require(bytes(website).length <= 200 && bytes(x).length <= 200 && bytes(telegram).length <= 200, "link too long");
        info_[token] = Info(logo, website, x, telegram, uint64(block.timestamp));
        emit InfoSet(token, msg.sender);
    }

    function infoOf(address token) external view returns (string memory logo, string memory website, string memory x, string memory telegram, uint64 updated) {
        Info storage i = info_[token];
        return (i.logo, i.website, i.x, i.telegram, i.updated);
    }
}
