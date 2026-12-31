# PRISM Launchpad contracts

Launch a token on PRISM Chain, pair it with PRISM (through WPRISM) or any other token, add the first liquidity and lock or burn the LP, all in one transaction. Anyone can then swap.

Live on PRISM Chain mainnet:

| Contract | Address |
|---|---|
| PrismLaunchpad | `0xaac8af7e3ba0db7017e2c15a2414fbcbeb1ee670` |
| PrismRouter | `0x5217301a8a41f0b818853cab7fa41efb207fc3e5` |
| PrismFactory | `0x51ff9ebb98e05a339997df6cf5e0982c56aebc96` |
| WPRISM | `0x7d58253f5ddb3a3a232a29e600e6c56f00f46e80` |
| TokenInfo | `0x5d38fce7a7950d9ee2fb5fa5b32047b38acab1f2` |

## What is in here

- `contracts/Launchpad.sol`: the launch token (fixed supply, no owner, no mint), the pools (x × y = k), the factory, the router, WPRISM, the fee split and the launchpad itself.
- `contracts/TokenInfo.sol`: logo and links for each launched token. Only the token's creator can set or change them, at any time after launch.
- `test/build.cjs`: compiles both files with the settings used on mainnet (solc 0.8.24, optimizer 200 runs, viaIR, evm paris) and writes `test/build.json`.

## How a launch works

1. Pick a name, symbol and supply. Every token is minted at launch; nobody can mint more later.
2. Pick the pair: PRISM, or any token contract on PRISM Chain.
3. Choose how much goes into the pool. The creator adds the first liquidity.
4. Lock the LP for 7, 30, 90 or 365 days, burn it forever, or keep it.
5. Choose a creator fee from 0% to 5% per trade, paid to one wallet, shared between up to 10 wallets, or sent 100% to a community wallet.
6. Optional: a logo and links (website, X, Telegram), saved in TokenInfo.

The fee is fixed once the token is launched. The page at [prismprotocol.tech/launchpad](https://prismprotocol.tech/launchpad/) shows every number before you confirm, and every transaction is simulated first.

## Build

```
npm install
npm run build
```
