# Changelog

Dates are in UTC.

## 2026-12-21

### Added
- **"What is live today"** table on the home and products pages, the same list as this README.
- Products page now covers all 13 features, including Console, Developer API, MCP for agents, API credits and Models & Trust.

### Changed
- Products list is more compact so all 13 fit on one screen. On phones the status table becomes stacked cards.

## 2026-12-20

### Added
- **Console** for developers: wallet sign-in, API keys stored as hashes, usage, limits and an audit log in UTC.
- **Developer API** in the OpenAI (`/v1/chat/completions`) and Anthropic (`/v1/messages`) formats, with a free daily allowance.
- **MCP server** for AI agents with six read-only Robinhood Chain tools and unsigned transfer drafts.
- **API credits**: burn PRISM from your own wallet to go past the free limit. Each transaction can be claimed once; failed calls give the credit back.
- **Daily credit cap per API key.**
- **Models** page and **Trust** page.
- Docs: guides for the developer API, MCP and API credits (15 guides).

### Changed
- Every product is out of beta. The vault keeps its small limits.

### Added (vault)
- **Vault** on Robinhood Chain: a contract you own that moves funds only when your wallet sends the transaction and your vault key signs the exact action with ML-DSA-44, checked on chain. Nonce, 10-minute deadline and a per-token 24-hour limit on every action.
- Vault page with mainnet and testnet, a review step and a simulation before every signature. Caps in the app: 0.05 ETH per day, 0.1 ETH per deposit.
- Vault guide in the docs.
- `contracts/` with `PQVault.sol` and the MIT-licensed ML-DSA verifier.
- Automated vault tests (23 checks) that run on every push.

## Earlier

### Added
- Website, wallet app, Lab, AI desk, Bridge page and Docs.
