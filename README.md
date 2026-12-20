<p align="center">
  <img src="assets/logo.svg" width="96" height="96" alt="PRISM logo">
</p>

<h1 align="center">PRISM</h1>

<p align="center">
  <b>See it before you sign.</b><br>
  A wallet for Robinhood Chain that runs every move on the chain first.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-beta-ffa35c" alt="status: beta">
  <img src="https://img.shields.io/badge/chain_id-4663-7fe7ff" alt="chain id 4663">
  <img src="https://img.shields.io/badge/license-MIT-7dffc4" alt="license MIT">
  <a href="https://github.com/prismprotocol-tech/prism/actions/workflows/vault-tests.yml"><img src="https://github.com/prismprotocol-tech/prism/actions/workflows/vault-tests.yml/badge.svg" alt="vault tests"></a>
  <img src="https://img.shields.io/badge/keys-never_leave_your_browser-9d8cff" alt="keys never leave your browser">
  <img src="https://img.shields.io/badge/times-UTC-8b95a7" alt="times in UTC">
</p>

<p align="center">
  <a href="https://prismprotocol.tech">Website</a> ·
  <a href="https://prismprotocol.tech/app/">Open the app</a> ·
  <a href="https://prismprotocol.tech/docs/">Docs</a> ·
  <a href="https://prismprotocol.tech/vault/">Vault</a> ·
  <a href="https://prismprotocol.tech/bridge/">Bridge</a> ·
  <a href="https://x.com/prismprotocolhq">X</a>
</p>

<p align="center">
  <img src="assets/banner.png" alt="PRISM: see it before you sign" width="100%">
</p>

> [!NOTE]
> PRISM is in beta. Start with small amounts. Nothing here is financial advice.

## What it does

Most wallet losses happen at the moment of signing: a look-alike address, an unlimited approval, a fake claim. PRISM puts a check in front of every one of those moments.

| Feature | What it does | Status |
|---|---|---|
| **Wallet** | Create, import (12/24 words or a private key), connect a browser wallet, or watch any address. Keys are encrypted in your browser. | Live |
| **Send** | Every transfer is simulated on Robinhood Chain before you sign. Look-alike addresses are flagged. | Live |
| **Swap** | Compares routes across pools, approves only the exact amount, shows the minimum you receive. | Live |
| **Lab** | Four short exercises with made-up data: drainer approvals, look-alike addresses, fake claims, recovery. No money involved. | Live |
| **AI desk** | Pick a model and ask a question. Reply time is measured on your own question. | Live |
| **Bridge** | Route, fee and arrival time first, live checks of the official contracts, then the official bridge. | Live |
| **Docs** | Twelve short guides, step by step. | Live |
| **Vaults** | A vault that only moves with a second, quantum-resistant key (ML-DSA-44) checked on chain. | Live (beta) |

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

## Vault (beta)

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
> Beta. The contract has not had a third-party review. In the app the daily limit is capped at 0.05 ETH and each deposit at 0.1 ETH. Lose the 24 words and the funds in the vault cannot be moved. Practise on testnet first: `/vault/?net=testnet`.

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

## Repository layout

```text
site/
  index.html        the website: home, products, lab, AI desk, how it works, bridge, docs
  app/index.html    the wallet app
  vault/            the vault page (index.html, pq.min.js, vault-artifact.js)
contracts/
  PQVault.sol       the vault contract (Solidity 0.8.28)
  vendor/           ML-DSA verifier library, MIT, with its license file
  test/             a small token used only in tests
test/               build script and vault tests (npm test)
.github/            test workflow and issue templates
assets/             logo and banner
```

Each page is one self-contained HTML file. There is no build step and no package to install. The vault page also loads two bundled scripts from its own folder.

## Run it locally

```bash
cd site
python -m http.server 8080
```

Then open `http://localhost:8080/`, `http://localhost:8080/app/` and `http://localhost:8080/vault/?net=testnet`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## Security

Found a problem? Please report it privately. See [SECURITY.md](SECURITY.md). Do not open a public issue for security bugs.

## License

[MIT](LICENSE)
