# PRISM Builder Kit

Build apps that use PRISM. Read PRISM Chain, accept PRISM payments, send PRISM and check PRISM Compute from your own code.

PRISM Chain signs every transaction with ML-DSA-44 (NIST FIPS 204), a quantum-resistant signature scheme. Blocks come every 5 seconds and are final once 3 of 4 validators sign them.

> PRISM Chain does not run third-party smart contracts yet. Today you build *around* the chain: payments, balances and compute, from your own app or server. Opening the chain to outside contracts is planned.

## Install

```bash
npm install
```

Node 20 or newer. Read calls need no packages at all.

## Endpoints

| What | URL |
|---|---|
| PRISM Chain mainnet | `https://rpc-mainnet.prismprotocol.tech` |
| PRISM Chain testnet (has a faucet) | `https://rpc-testnet.prismprotocol.tech` |
| PRISM Compute | `https://api.prismprotocol.tech/compute` |

Chain routes: `GET /status`, `GET /blocks?limit=20`, `GET /block/:height`, `GET /tx/:hash`, `GET /account/:address`, `POST /tx`, `GET /bridge`. Testnet only: `POST /faucet {"addr":"0x..."}`.

Compute routes: `GET /status`, `GET /job/:id`.

## Accept a payment

Give the customer your PRISM Chain address and an order id. They send PRISM with the order id as the memo. Your server waits for it:

```js
import { PrismChain } from './prism.mjs';
const chain = new PrismChain();
const paid = await chain.waitForPayment({ to: '0xYourAddress', memo: 'order-1001', amount: '25' });
if (paid) console.log('Paid in block', paid.height, 'tx', paid.hash);
```

A payment counts only if it goes to your address, carries the exact memo and is at least the amount. Blocks are final as soon as they are made, so there is no need to wait for extra confirmations.

## Send PRISM

```js
import { PrismChain, TESTNET } from './prism.mjs';
import { keysFromWords } from './sign.mjs';
const chain = new PrismChain(TESTNET);
const keys = keysFromWords(process.env.PRISM_WORDS); // your 24 words, from an env var
const hash = await chain.send({ keys, to: '0x...', amount: '1.5', memo: 'order-1001' });
```

The fee is 0.001 PRISM. Keep your 24 words out of code and out of git. Try everything on testnet first.

## Read the chain

```js
const s = await chain.status();         // height, validators, min fee
const a = await chain.account('0x...'); // balance, nonce, last 50 transactions
const t = await chain.tx('0x...');      // one transaction
```

## PRISM Compute

```js
import { PrismCompute } from './prism.mjs';
const c = new PrismCompute();
const s = await c.status(); // machines for rent and free slots
const j = await c.job(12);  // one rental job
```

Renting is paid on Robinhood Chain with PRISM Compute Credit from a browser wallet at prismprotocol.tech/compute.

## Examples

```bash
node examples/chain-status.mjs
node examples/compute-status.mjs
node examples/accept-payment.mjs 0xYourAddress order-1001 25
PRISM_WORDS="..." node examples/send.mjs 0xTo 1.5 order-1001 testnet
```

## License

MIT
