# Third-party code

`MLDSA.sol` and `IMLDSAVerifier.sol` come from the open-source mldsa-solidity library (commit 088fee22), released under the MIT License. The full license text is in `LICENSE-mldsa-solidity`.

`IERC165.sol` is a minimal interface stub added so the library compiles on its own. The import path in `IMLDSAVerifier.sol` was changed to point to it. No other changes were made.
