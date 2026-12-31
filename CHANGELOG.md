# Changelog

Dates are in UTC.

## 2026-12-31

### Added
- `site/launchpad/`: PRISM Launchpad, live on PRISM Chain mainnet. Launch a token, pair it with PRISM or any token, add the first liquidity and lock or burn the LP in one step. Choose a creator fee from 0% to 5% and who receives it. Logo, website, X and Telegram can be added at launch and changed later by the creator. Anyone can swap.
- `launchpad/`: the Launchpad contracts (`Launchpad.sol`, `TokenInfo.sol`) with a build script that uses the same compiler settings as the mainnet deployment, and the mainnet addresses.

### Changed
- `site/home/`: a wide Launchpad box and a wide Hugging Face box (model, live demo and dataset for Lumen) at the top of the tools.
- Header: X, Telegram, GitHub and Hugging Face icons now in colour.
- Menu: Launchpad added under Build, in All tools and in the footer.
- `site/chain/`: the bridge page shows the new arrival time. Up to 10,000,000 PRISM into PRISM Chain now arrives in about a minute; larger amounts wait for a safe block on Robinhood Chain, about 15 minutes. Measured on mainnet: 29 seconds, down from 9.5 minutes before the upgrade.
- `site/launchpad/`, `site/create/`, `site/verify/`: mainnet only. The testnet switch is gone.

## 2026-12-30

### Added
- `site/check/`: Token Check. Paste any token on Robinhood Chain and read its holders, the wallet that made it, wallets that got their first tokens in the launch block, burned supply, and owner and mint checks, straight from the chain in your browser. Neutral wording, with a share card.
- `site/teach/`: Teach the AI. Write a lesson as questions and answers, train a tiny model in your browser, mark wrong answers, type the right one and train it again. Nothing leaves the tab.
- `site/forge/`: PRISM Forge. Make your own AI with a name, instructions and examples, and set a price per answer in PRISM. Anyone can ask it; the creator earns everything above the base model price. Every answer comes with a receipt signed with ML-DSA-44, and a failed answer is not charged.
- `site/shape/`: 3D Studio. Describe an object in one sentence and get a 3D scene you can turn around in the browser, then save it as GLB or as a picture. Paid in PRISM per scene; nothing is charged if no usable scene comes back.
- `site/home/img/`: screenshots that show where to click in each step of the home page guide.

### Changed
- `site/home/`: every tool now sits on the home page in groups (AI tools, wallet and staking, compute, PRISM Chain, developers, train your own AI, free tools, learn), followed by a step-by-step guide with a read-only "Where am I?" check of your balances.
- Top menu and footer: fewer links. The menu is now Tools, Chain, Build, Staking and Learn.
- `site/tools.js`: the Bridge link in the tool panel now opens the PRISM Chain bridge, and the panel is safe from other scripts that use the same global name.
- `site/trust/`: a second team test wallet is listed.

## 2026-12-29

### Added
- `site/builder/`: Site Builder. Describe a page in one sentence and get a live link. Ask for changes and it rebuilds. Paid in PRISM per page, with a receipt signed with ML-DSA-44.
- `site/studio/`: Image Studio. Make a picture from text, then paint over a part to redraw it. Paid in PRISM per result.
- `site/video/`: Video Studio. The clip is written out with timings; click a sentence to cut it and save the edited video. Editing runs in your browser.
- `site/automations/`: Automations. Free price alerts and page-change alerts, here on the page or in your own channel through a webhook. Up to 5 watches.
- `site/tools.js`, `site/tools.css`: shared wallet panel for the new tools: browser key, balances, top up and take back.

### Changed
- `site/models/`: now the Model Directory. Pay-per-call models in PRISM APIs sit at the top of the page, each linked to the tool that uses it.
- `site/pricing/`: every price of the new tools in one table.
- `site/home/` and the menus on other pages: the new tools and the Model Directory are listed under Products.

## 2026-12-28

### Added
- `site/scan/`: PRISM Scan. Paste any address and see if its public key is already exposed on Ethereum, Robinhood Chain, Base, Arbitrum and Optimism. Read-only, with a share card.
- `site/lucky/`: PRISM Lucky Block. Free giveaways: lock a list, and a future PRISM Chain block signed with ML-DSA-44 picks the winners. The same result in every browser.
- `site/stats/`: PRISM Stats. Live numbers read straight from PRISM Chain, Robinhood Chain and PRISM APIs, plus a search box for PRISM Chain.
- `site/track/`: Bridge Tracker. Follow a bridge transfer step by step: locked, signed by the validators, arrived.
- `site/start/`: Start Here. Buy, stake and bridge PRISM in 3 steps, with a read-only progress check.
- `site/apis/`: Voice APIs. Text to speech and speech to text, paid in PRISM, with a signed receipt. Record or upload a clip on the page.

### Changed
- `site/stake/`: your own stake, unstake and claim history, and earned NVDA marked live.
- `site/chain/`: searching a Robinhood Chain hash now says what it is, and bridge transfers link to the tracker. The bridge page links to the tracker after a lock.
- `site/theme.js`: the home page orbit now shows the new tools.

## 2026-12-27

### Added
- `site/draw/`: Verify a draw. Giveaway winners are picked from a PRISM Chain block that did not exist when the draw started; anyone can paste a result and re-check it.
- `site/apis/`: Image from text, paid in PRISM per result. The page shows the image and checks its ML-DSA-44 signed receipt.
- `site/intro/`: a new intro screen when the website opens.

### Changed
- `site/stake/`: live staking activity (every stake, unstake and claim) read from the contract.
- `site/compute/`: a public receipt for every GPU job, a daily spend limit checked before you sign, and "Pick for me" with fast machines first.
- `site/chain/bridge/`: the daily bridge limit is now 10,000,000 PRISM each way.
- Every page uses the dark grid look.

## 2026-12-25

### Added
- `bridge/`, `staking/`, `compute/`: source and tests for PrismBridge, PrismStaking, PrismCredit and ComputeEscrow, the contracts deployed on Robinhood Chain mainnet.
- `mind/`: PRISM Mind, a small model stored on PRISM Chain and run in the browser, with its training script and storage contract.
- `site/`: every page now live on prismprotocol.tech, including PRISM Chain (explorer, blocks, transactions, validators, wallet, faucet, bridge, contracts), Live, Stake, Bridge, Compute, Desk, Connect (`connect.js`), Create, Build with a starter dapp, Gate, APIs, Mind and Verify.
- `builder-kit/`: contracts and new examples (deploy and call a contract, create a token, faucet).

### Changed
- README: PRISM is presented as a quantum-resistant Layer 1. New banner.
- Site wording: the GitHub, AI desk and staking texts now say exactly what is public and what the staking owner can do.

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
