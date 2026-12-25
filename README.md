<p align="center">
  <img src="assets/logo.svg" width="96" height="96" alt="PRISM logo">
</p>

<h1 align="center">PRISM</h1>

<p align="center">
  <b>Quantum-resistant Layer 1.</b><br>
  Every transaction and every block on PRISM Chain is signed with ML-DSA-44. The PRISM token lives on Robinhood Chain.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/mainnet-live-7dffc4" alt="mainnet live">
  <img src="https://img.shields.io/badge/signatures-ML--DSA--44-9d8cff" alt="ML-DSA-44 signatures">
  <img src="https://img.shields.io/badge/blocks-5_seconds-7fe7ff" alt="5 second blocks">
  <img src="https://img.shields.io/badge/final_at-3_of_4-7dffc4" alt="final at 3 of 4 validators">
  <img src="https://img.shields.io/badge/license-MIT-7dffc4" alt="license MIT">
  <a href="https://github.com/prismprotocol-tech/prism/actions/workflows/vault-tests.yml"><img src="https://github.com/prismprotocol-tech/prism/actions/workflows/vault-tests.yml/badge.svg" alt="vault tests"></a>
  <img src="https://img.shields.io/badge/times-UTC-8b95a7" alt="times in UTC">
</p>

<p align="center">
  <a href="https://prismprotocol.tech">Website</a> ·
  <a href="https://prismprotocol.tech/chain/">Chain</a> ·
  <a href="https://prismprotocol.tech/live/">Live</a> ·
  <a href="https://prismprotocol.tech/stake/">Stake</a> ·
  <a href="https://prismprotocol.tech/bridge/">Bridge</a> ·
  <a href="https://prismprotocol.tech/app/">Wallet</a> ·
  <a href="https://prismprotocol.tech/docs/">Docs</a> ·
  <a href="https://prismprotocol.tech/console/">Console</a> ·
  <a href="https://prismprotocol.tech/trust/">Trust</a> ·
  <a href="https://x.com/prismprotocolhq">X</a> ·
  <a href="https://t.me/prismprotocol_hq">Telegram</a>
</p>

<p align="center">
  <img src="assets/banner.png" alt="PRISM: quantum-resistant Layer 1" width="100%">
</p>

> [!NOTE]
> PRISM is live. Start with small amounts. Nothing here is financial advice.

## PRISM Chain

PRISM Chain signs every transaction and every block with ML-DSA-44, a post-quantum signature scheme (public key 1,312 bytes, signature 2,420 bytes). Four validators run on separate servers; a block is final once 3 of 4 have signed it, and a new block comes about every 5 seconds. Mainnet has been live since 21 Dec 2026, 13:10 UTC.

| | |
|---|---|
| RPC | `https://rpc.prismprotocol.tech` |
| Mainnet RPC | `https://rpc-mainnet.prismprotocol.tech` |
| Testnet RPC | `https://rpc-testnet.prismprotocol.tech` |
| Status | `/status`, `/genesis`, `/block/:height` on any RPC |

Measured on testnet: 1,000 transactions, all included, about 17 TPS, with blocks staying at about 5 seconds.

PRISM moves 1:1 between Robinhood Chain and PRISM Chain through the [bridge](https://prismprotocol.tech/bridge/).

## Wallet: what it does

Most wallet losses happen at the moment of signing: a look-alike address, an unlimited approval, a fake claim. PRISM puts a check in front of every one of those moments.

| Feature | What it does | Status |
|---|---|---|
| **Wallet** | Create, import (12/24 words or a private key), connect a browser wallet, or watch any address. Keys are encrypted in your browser. | Live |
| **Send** | Every transfer is simulated on Robinhood Chain before you sign. Look-alike addresses are flagged. | Live |
| **Swap** | Compares routes across pools, approves only the exact amount, shows the minimum you receive. | Live |
| **Lab** | Four short exercises with made-up data: drainer approvals, look-alike addresses, fake claims, recovery. No money involved. | Live |
| **AI desk** | Pick a model and ask a question. Reply time is measured on your own question. | Live |
| **Bridge** | Route, fee and arrival time first, live checks of the official contracts, then the official bridge. | Live |
| **Docs** | Fifteen short guides, step by step. | Live |
| **Vaults** | A vault that only moves with a second, quantum-resistant key (ML-DSA-44) checked on chain. | Live, small limits |
| **One Bit** | Flip one bit of a real ML-DSA-44 signature in your browser and watch the check fail. | Live |
| **Console** | Sign in with your wallet, create API keys, see usage and an audit log in UTC. | Live |
| **Developer API** | Chat models in the OpenAI and Anthropic formats. Free daily allowance. | Live |
| **MCP for agents** | One server URL with read-only Robinhood Chain tools and unsigned transfer drafts. | Live |
| **API credits** | Burn PRISM from your own wallet to go past the free limit. Daily credit cap per key. | Live |
| **Models / Trust** | Every model with its price, and a page that shows where each piece of your data goes. | Live |

## How a send works

```mermaid
flowchart LR
  A[You fill in<br/>token, amount, address] --> B[Prepare]
  B --> C[Simulate on<br/>Robinhood Chain]
  C -->|fails| X[Nothing is sent.<br/>You see the reason.]
  C -->|passes| D[Review: fee,<br/>look-alike check]
  D --> E[You tick the box<br/>and sign]
  E --> F[Receipt, time in UTC]
```

What the review step shows (example output, shortened):

```text
SEND  0.010 ETH  →  0x000000000000000000000000000000000000dEaD
simulation   passed
network fee  ~0.0000021 ETH
look-alike   no match in your history
[ ] I checked the full address
```

## Vault

A vault is a small contract that you deploy and own. Funds leave it only when **both** keys agree:

1. your wallet sends the transaction, and
2. your vault key signs that exact action with **ML-DSA-44** (FIPS 204), a quantum-resistant signature checked on chain.

```mermaid
flowchart LR
  A[Withdraw: token,<br/>to, amount] --> B[Digest built in<br/>your browser]
  B --> C[Vault key signs<br/>ML-DSA-44]
  C --> D[Simulate on<br/>Robinhood Chain]
  D -->|passes| E[Your wallet signs<br/>the transaction]
  E --> F[Contract checks owner,<br/>deadline, key, signature,<br/>nonce, daily limit]
```

- The vault key comes from 24 words that you write on paper. It is only held in the open tab, never sent anywhere.
- Optional: download an encrypted backup file of the 24 words. It is locked in your browser with a password of 12+ characters (AES-256-GCM, key from PBKDF2-SHA256 with 600,000 rounds) and restored with the same password. Keep the paper words too.
- Every action has a nonce, a 10-minute deadline and a per-token 24-hour limit.
- Each person deploys their own vault. There is no shared contract and no admin key.

Measured on Robinhood Chain Testnet (one run, gas price 0.01 gwei):

| Action | Gas | Fee |
|---|---|---|
| Withdraw with ML-DSA-44 check | 5,963,758 | 0.0000596 ETH |
| Same transaction with a changed signature, amount or address | rejected | none |

Run the tests yourself:

```bash
npm ci
npm test
```

They compile the contract and run 23 checks in a local EVM with real ML-DSA-44 signatures: a valid withdrawal, replay, wrong wallet, changed recipient or amount, wrong key, one flipped bit, expired deadline, the 24-hour limit, tokens and key rotation.

> [!WARNING]
> Start small. In the app the daily limit is capped at 0.05 ETH and each deposit at 0.1 ETH. Lose the 24 words (and your backup file) and the funds in the vault cannot be moved. Practise on testnet first: `/vault/?net=testnet`.

## For developers

Sign in to the [Console](https://prismprotocol.tech/console/) with a browser wallet or with the wallet you made in the PRISM app (a free message signature, not a transaction) and create an API key. With **Sign in with PRISM wallet**, the app opens in a small window on the same site, and every signature and transaction is confirmed there. PRISM keeps only a SHA-256 hash of each key.

| | |
|---|---|
| Base URL | `https://prism-ai.prismprotocoltech.workers.dev/v1` |
| Chat, OpenAI format | `POST /v1/chat/completions` |
| Chat, Anthropic format | `POST /v1/messages` |
| Models | `GET /v1/models` or [the models page](https://prismprotocol.tech/models/) |
| Your limits | `GET /v1/limits`: holder tier, balance read, what is left today, credits. Not counted as a request |
| MCP server | `https://prism-ai.prismprotocoltech.workers.dev/mcp` |
| Auth | `Authorization: Bearer prism_...` (or `x-api-key` for the Anthropic format) |

```bash
curl https://prism-ai.prismprotocoltech.workers.dev/v1/chat/completions \
  -H "Authorization: Bearer $PRISM_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"MODEL_ID","messages":[{"role":"user","content":"Hello"}]}'
```

Pick `MODEL_ID` from `GET /v1/models`. Keep the key in an environment variable, never in code.

### MCP for agents

Add the MCP server URL to your client with the `Authorization: Bearer` header. The Console shows settings for common clients.

| Tool | What it does |
|---|---|
| `chain_status` | Latest block, gas price and chain id |
| `get_balance` | ETH or ERC-20 balance of an address |
| `token_info` | Name, symbol, decimals, total supply and code size of a token. Facts, not a safety verdict |
| `simulate_transaction` | Runs a transaction against the latest block without sending it |
| `prepare_transfer` | Drafts and simulates an ETH or token transfer and returns it **unsigned** |
| `get_transaction` | Status of a transaction by hash |

The server never signs, sends or approves anything. Every tool call is logged in your Console audit log.

### Limits and credits

| | Free plan | Holder tier 1 (100,000 PRISM) | Holder tier 2 (1,000,000 PRISM) | After the free limit |
|---|---|---|---|---|
| API requests | 50 a day | 100 a day | 200 a day | 1 credit each |
| MCP tool calls | 300 a day | 600 a day | 1,200 a day | 1 credit each |
| Output per reply | 700 tokens | 700 tokens | 700 tokens | 700 tokens |
| Reset | 00:00 UTC | 00:00 UTC | 00:00 UTC | 00:00 UTC |

Holder tiers use the PRISM balance of the wallet you sign in with, read on Robinhood Chain at sign-in, at most once an hour after that, or when you press Refresh. Nothing is locked or sent.

```bash
curl https://prism-ai.prismprotocoltech.workers.dev/v1/limits \
  -H "Authorization: Bearer $PRISM_API_KEY"
```

Credits are paid by burning PRISM: your own wallet sends it to `0x000000000000000000000000000000000000dEaD`. The Console checks your balance and simulates the burn before you sign, then reads the finished transaction on Robinhood Chain and adds credits to the signed-in account. Each transaction can be claimed once. Failed calls give the credit back. Burns cannot be undone.

Credits can also be paid in ETH: choose **Pay ETH** in the Console and your wallet sends ETH to the PRISM credits address shown there, after the same balance check and simulation. The Console shows the ETH price per credit. Payments are read on Robinhood Chain and cannot be refunded.

Each API key can have a daily credit cap, so a leaked key cannot spend more than that. The current price per credit is shown in the Console.

The API server is not part of this repository.

## Safety model

- **Keys stay in your browser.** Encrypted with your password (PBKDF2-SHA256, 600,000 rounds, then AES-256-GCM). There is no server that holds keys and no relayer.
- **Simulate first.** Every send, approval and swap is run against the chain before it reaches your signature.
- **Exact approvals only.** PRISM never asks for an unlimited allowance.
- **Auto-lock** after 15 idle minutes. Removing a wallet requires typing `REMOVE`.
- **Times are in UTC** everywhere.

## Network

| | |
|---|---|
| Network | Robinhood Chain |
| Chain ID | `4663` |
| Currency | ETH |
| RPC | `https://rpc.mainnet.chain.robinhood.com` |
| Explorer | [robinhoodchain.blockscout.com](https://robinhoodchain.blockscout.com) |

## PRISM token

The official PRISM token contract on Robinhood Chain. Other tokens with the same ticker are not this project.

| | |
|---|---|
| Contract | `0x5fd0489393f1219c36d24df9452a1016b03919ed` |
| Explorer | [View on Blockscout](https://robinhoodchain.blockscout.com/token/0x5fd0489393f1219c36d24df9452a1016b03919ed) |
| Website | [prismprotocol.tech](https://prismprotocol.tech) |
| Use | Burned for API credits in the [PRISM Console](https://prismprotocol.tech/console) |

## Mainnet contracts: bridge, staking, compute

Source and tests for the PRISM contracts deployed on Robinhood Chain mainnet.
Each contract's source is also verified on the Robinhood Chain explorer.

| Contract | Folder | Mainnet address |
|---|---|---|
| PrismBridge | `bridge/` | `0xdD134CE2CdA476ba93Db142Dde4fccf8c25f13a0` |
| PrismStaking | `staking/` | `0xd39F4D67BE110FfB95689432f2a76fE1f48c4b52` |
| PrismCredit | `compute/` | `0x7098D97d56f327A82ee8aBD92E136273fdA5182D` |
| ComputeEscrow | `compute/` | `0x33c0341be684d4C0abCC1a79aA3aC981736f915d` |

PRISM token: `0x5fd0489393f1219c36d24df9452a1016b03919ed`

### Run the tests

Needs Node.js 20 or newer. In `bridge/`, `staking/` or `compute/`:

```
npm install
npm test
```

Compiler settings: solc 0.8.28, viaIR, optimizer 200 runs, EVM cancun.
The compiled runtime size of each contract matches the code deployed at the address above.

### What the owner can and cannot do

**PrismStaking.** Stakers can unstake and claim at any time. The owner can add NVDA reward rounds (`addReward`), change the payout length between rounds (`setDuration`), stop a running round (`stopRound`), pause new stakes (`pauseStaking`), and take back NVDA that no staker has earned yet (`withdrawKept`). The owner can never touch staked PRISM or rewards already earned by stakers. Note: an older comment at the top of the deployed source says unearned rewards never go back to the team; the code above (`withdrawKept`) is what actually runs.

**PrismBridge.** `lock` holds PRISM on Robinhood Chain and PRISM Chain mints the same amount. `release` pays out only when at least 3 of the 4 validator ML-DSA-44 signatures check out on chain. The owner can only pause and set daily limits; it cannot move locked PRISM.

**ComputeEscrow.** `cancelUnstarted` gives a full refund only before the operator marks the job as started.

### Not in this repository

The PRISM Chain node, the API server and the GPU rental service are not public.

## Repository layout

```text
site/
  index.html        the website: home, products, lab, AI desk, how it works, bridge, docs
  app/index.html    the wallet app
  vault/            the vault page (index.html, pq.min.js, vault-artifact.js)
  console/          the developer Console: keys, usage, MCP, credits, audit log
  models/           every model with its price
  trust/            where your data goes, and what PRISM does not do
contracts/
  PQVault.sol       the vault contract (Solidity 0.8.28)
  vendor/           ML-DSA verifier library, MIT, with its license file
  test/             a small token used only in tests
test/               build script and vault tests (npm test)
bridge/             PrismBridge contract and tests
staking/            PrismStaking contract and tests
compute/            PrismCredit and ComputeEscrow contracts and tests
.github/            test workflow and issue templates
assets/             logo and banner
```

Each page is one self-contained HTML file. There is no build step and no package to install. The vault page also loads two bundled scripts from its own folder.

## Run it locally

```bash
cd site
python -m http.server 8080
```

Then open `http://localhost:8080/`, `http://localhost:8080/app/` and `http://localhost:8080/vault/?net=testnet`. The website itself is served with one copy of `index.html` per section (`/products/`, `/docs/` and so on).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## Security

Found a problem? Please report it privately. See [SECURITY.md](SECURITY.md). Do not open a public issue for security bugs.

## License

[MIT](LICENSE)
