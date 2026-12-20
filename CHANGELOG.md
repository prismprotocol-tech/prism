# Changelog

Dates are in UTC.

## 2026-12-20

### Added
- **Vault (beta)** on Robinhood Chain: a contract you own that moves funds only when your wallet sends the transaction and your vault key signs the exact action with ML-DSA-44, checked on chain. Nonce, 10-minute deadline and a per-token 24-hour limit on every action.
- Vault page with mainnet and testnet, a review step and a simulation before every signature. Beta caps in the app: 0.05 ETH per day, 0.1 ETH per deposit.
- Vault guide in the docs (12 guides).
- `contracts/` with `PQVault.sol` and the MIT-licensed ML-DSA verifier.
- Automated vault tests (23 checks) that run on every push.

## Earlier

### Added
- Website, wallet app, Lab, AI desk, Bridge page and Docs.
