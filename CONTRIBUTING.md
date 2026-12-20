# Contributing

Thanks for taking a look.

## Before you start

- **Security bugs:** report them privately. See [SECURITY.md](SECURITY.md).
- Never put words, private keys, passwords or real wallet addresses in an issue, a pull request or a test. For a recipient in tests, use the burn address `0x000000000000000000000000000000000000dEaD`.
- Times are in UTC everywhere.

## Site

Each page is one HTML file in `site/`. Run it with:

```bash
cd site
python -m http.server 8080
```

## Vault contract

```bash
npm ci
npm test
```

This compiles `contracts/PQVault.sol` and runs it in a local EVM with real ML-DSA-44 signatures. A change to the contract should come with a test in `test/vault.test.mjs`.

## Pull requests

- Keep each one small and about one thing.
- Say what you changed and how you checked it.
- New features stay marked as planned until they are live.
