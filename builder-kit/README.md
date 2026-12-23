# PRISM Builder Kit

Build apps that use PRISM. Read PRISM Chain, accept PRISM payments, send PRISM and check PRISM Compute from your own code.

PRISM Chain signs every transaction with ML-DSA-44 (NIST FIPS 204), a quantum-resistant signature scheme. Blocks come every 5 seconds and are final once 3 of 4 validators sign them.

> New: Solidity smart contracts and built-in modules (tokens, escrow, multi-sig) are live on PRISM Chain **mainnet** since block 27,050 (23 Dec 2026, 03:56 UTC), and on testnet. Try everything free on testnet first.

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

# contracts and modules (the examples use testnet; switch to MAINNET in the code when ready)
node examples/faucet.mjs 0xYourAddress
PRISM_WORDS="..." node examples/create-token.mjs TEST "Test token" 1000000 2
PRISM_WORDS="..." node examples/deploy-counter.mjs
PRISM_WORDS="..." node examples/call-counter.mjs 0xYourContract
```


## Smart contracts (mainnet and testnet)

- Write contracts in Solidity and compile with `solc` (evmVersion `cancun`). `contracts/Counter.sol` and its compiled `contracts/Counter.json` are included.
- `chain.deploy({ keys, bytecode, args })` deploys, `chain.call({ keys, to, data })` sends a signed call, `chain.read({ to, data })` reads for free.
- Gas is paid in PRISM: 1,000,000 gas = 0.01 PRISM. You pay for gas used; the rest comes back. Max 5,000,000 gas per transaction, 10,000,000 per block.
- `msg.sender` is your PRISM Chain address. Contract chain id: 46640 on mainnet, 46641 on testnet.
- Sending PRISM to a contract needs a v2 call (`chain.call` with `amount`), plain sends to contracts are refused so funds cannot get stuck.

## Built-in modules (mainnet and testnet)

| Module | Address | What it does |
|---|---|---|
| Token | `0x00000000000000000000000000000000000070ce` | Create a token (0.1 PRISM), send it |
| Escrow | `0x00000000000000000000000000000000000e5c40` | Lock PRISM for a payee, release or refund |
| Multi-sig | `0x0000000000000000000000000000000000005160` | Shared account, pays after enough owners approve |

New routes: `GET /contracts`, `POST /call`, `GET /code/:addr`, `GET /modules`, `GET /token/:id[/:addr]`, `GET /escrow/:id`, `GET /multisig/:id`, `GET /proposal/:id`.

## PRISM Connect (websites)

For a website, add one line instead of handling keys yourself. Users press Connect, then confirm each transaction in a PRISM popup. Their keys stay in their PRISM wallet.

```html
<script src="https://prismprotocol.tech/connect.js"></script>
<script>
  const { address } = await PrismConnect.connect({ network: 'mainnet' }); // or 'testnet'
  await PrismConnect.call({ to: '0xContract', data: PrismConnect.fn('bump()') });
</script>
```

Also built in: `sendPrism`, `createToken`, `sendToken`, `createEscrow`, `createMultisig`, `deploy`, `read`. No-code version: https://prismprotocol.tech/create

## Ideas you can build

Onchain games, voting and polls, marketplaces with escrow, NFTs and collectibles, crowdfunding with automatic refunds, memberships and access. These are ideas to build with your own Solidity contract, not ready-made apps.

## License

MIT
