# PRISM Mind

A small language model whose weights are stored on PRISM Chain, piece by piece, and that runs in the browser.

- `train.py` trains the model, `export.py` turns it into int8 weights (`lumen.bin`).
- `lumen.js` runs it with only `+ - * /` and `sqrt`, so every browser and every machine gives the same words for the same prompt.
- `contracts/LumenModel.sol` stores the pieces on chain. The fingerprint and the hash of every piece are fixed at deploy; a piece that does not match is refused. No owner, no edit, no delete.
- `wire.py` shows how a page reads the pieces back from PRISM Chain.

Try it at [prismprotocol.tech/mind](https://prismprotocol.tech/mind/).
