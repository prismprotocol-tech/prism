// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @title LumenModel: a small model stored on PRISM Chain, piece by piece.
/// The fingerprint of the whole model and the hash of every piece are fixed at deploy.
/// Anyone may store a piece; a piece that does not match its hash is refused.
/// There is no owner, no edit and no delete.
contract LumenModel {
    string public name;
    string public format;          // how to read the bytes, e.g. "lumen-gpt-int8-v1"
    bytes32 public immutable fingerprint; // keccak256 of all pieces joined in order
    uint256 public immutable totalSize;   // bytes
    bytes32[] private _hash;
    address[] private _at;
    uint256 public stored;

    event PieceStored(uint256 indexed index, address at, address by);

    constructor(string memory name_, string memory format_, bytes32 fingerprint_, uint256 totalSize_, bytes32[] memory hashes_) {
        require(hashes_.length > 0 && hashes_.length <= 64, "bad piece count");
        name = name_; format = format_; fingerprint = fingerprint_; totalSize = totalSize_;
        _hash = hashes_; _at = new address[](hashes_.length);
    }

    function pieceCount() external view returns (uint256) { return _hash.length; }
    function complete() external view returns (bool) { return stored == _hash.length; }
    function piece(uint256 i) external view returns (bytes32 hash, address at) { return (_hash[i], _at[i]); }
    function pieces() external view returns (bytes32[] memory, address[] memory) { return (_hash, _at); }

    /// Store piece i. Its bytes become the code of a new contract (behind one 0x00 byte), so they can never change.
    function store(uint256 i, bytes calldata data) external returns (address a) {
        require(i < _hash.length, "no such piece");
        require(_at[i] == address(0), "already stored");
        require(keccak256(data) == _hash[i], "piece does not match");
        require(data.length + 1 <= 24576, "piece too big");
        bytes memory init = abi.encodePacked(hex"61", uint16(data.length + 1), hex"80600c6000396000f300", data);
        assembly { a := create(0, add(init, 32), mload(init)) }
        require(a != address(0), "create failed");
        _at[i] = a; stored += 1;
        emit PieceStored(i, a, msg.sender);
    }
}
