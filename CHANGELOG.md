# Changelog

Dates are in UTC.

## 2026-12-23

### Added
- **Smart contracts on PRISM mainnet.** Solidity contracts (EVM, Cancun rules) are live on mainnet since block 27,050 (03:56 UTC), and on testnet since block 27,700. Contract chain id: 46640 on mainnet, 46641 on testnet. Gas is paid in PRISM: 1,000,000 gas = 0.01 PRISM, unused gas comes back. Max 5,000,000 gas per transaction and 10,000,000 per block.
- **Built-in modules on mainnet and testnet:** tokens, escrow and multi-sig accounts, from the same block. Creating a token, an escrow or a multi-sig costs 0.1 PRISM.
- New RPC routes: `GET /contracts`, `POST /call`, `GET /code/:addr`, `GET /modules`, `GET /token/:id[/:addr]`, `GET /escrow/:id`, `GET /multisig/:id`, `GET /proposal/:id`. Testnet: `POST /faucet`.
- **PRISM Connect** (`/connect.js`): one script tag gives any website a Connect PRISM Wallet button. Every transaction opens a PRISM popup (`/connect/`) that shows the requesting site, what will happen and the max fee; nothing is sent until the user enters their password and presses Confirm. Keys stay in the PRISM wallet.
- **Create** (`/create/`): no-code forms to create and send tokens, open escrows and create multi-sig wallets, on testnet or mainnet, with a one-click testnet faucet.
- **Starter dapp** (`/build/starter/`): one HTML file that connects, reads and writes a contract.
- Build page and Builder Kit 0.3.0: PRISM Connect docs and ideas you can build with code (games, voting, marketplaces, NFTs, crowdfunding, memberships).

### Checked before switching on
- Replayed the full history of testnet and mainnet with the new node code: identical state.
- Total supply checked after every test; refused pushes into the bridge and module addresses; max-gas blocks with all 4 nodes agreeing; a node rebuilt from zero reaches the same state.

## 2026-12-22

### Changed
- **New interface on every page.** Light paper background with a fine grid, ink text and one blue accent, wider pages (up to 1600px) and the Inter Tight typeface for titles. Every word on every page is the same as before; only the look changed.
- Home: a particle prism with slow orbits in the first screen, and slow orbit lines behind every page.
- Home: six product cards (PRISM Chain, GPU Compute, PRISM Desktop, Wallet, Console, AI desk), each with its own moving line drawing.
- AI desk: every model card has its own moving ribbon in its own colour.
- Cards and panels now have their own tint and a soft light sweep, so they stand out from the page.
- Titles slide in word by word; the accent line has a slow blue shine.
- People who turn on "reduce motion" in their system settings get a still page.

### Added
- `site/theme.css` and `site/theme.js`: the new look as one layer on top of the existing pages. No build step.
- `site/fx.js` and `site/demo.js`: the shared title motion and the example chat on each page, now in the repo.

## 2026-12-21

### Added
- **One Bit** (`/onebit/`): your browser makes a fresh ML-DSA-44 key, signs a payment message, and lets you flip any single bit of the message, signature or public key to watch the check refuse it. Nothing is sent anywhere.
- Credits paid in ETH: **Pay ETH** in the Console sends ETH from your own wallet to the PRISM credits address, after a balance check and a simulation. The worker reads the payment on Robinhood Chain and adds credits. History shows burns and payments together.
- Console: **Sign in with PRISM wallet**. The PRISM app opens in a small window on the same site; you unlock your wallet there and confirm every signature and transaction in it. Buying credits works the same way.
- App: message signing now shows the full message before you confirm.
- Vault: optional encrypted backup file for the vault key. Your 24 words, locked in the browser with a password (AES-256-GCM, PBKDF2-SHA256, 600,000 rounds), and a matching "Restore from backup file". The file never leaves the browser unless you move it.
- `GET /v1/limits`: read your holder tier, what is left today and your credits with an API key. It does not count as a request.
- Docs section "Holder tiers".
- Console sidebar shows your holder tier instead of always saying "Free plan".
- **"What is live today"** table on the home and products pages, the same list as this README.
- Products page now covers all 13 features, including Console, Developer API, MCP for agents, API credits and Models & Trust.

### Changed
- Products list is more compact so all 13 fit on one screen. On phones the status table becomes stacked cards.

### Added (Console)
- **Holder tier**: wallets that hold PRISM get a larger free daily allowance. From 100,000 PRISM: 100 API requests and 600 MCP calls a day. From 1,000,000 PRISM: 200 and 1,200. The balance is read on Robinhood Chain at sign-in, at most once an hour after that, or on Refresh. Nothing is locked or sent.
- Console sign-in now uses the private Robinhood Chain RPC when it is set, with the public RPC as a fallback.

### Fixed
- Docs pages no longer run wider than a phone screen.
- On phones, the products menu now scrolls to the product you are viewing.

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
