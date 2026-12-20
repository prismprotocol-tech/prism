# Security

PRISM handles keys and signatures, so security reports are welcome and taken seriously.

## How to report

Use **Report a vulnerability** under the **Security** tab of this repository. That sends a private report that only the maintainers can see.

Please include:

- what you found and where (page, function, line),
- the steps to reproduce it,
- what an attacker could do with it.

Do not open a public issue, and do not test against real users' funds. Use the burn address `0x000000000000000000000000000000000000dEaD` or a testnet.

## Scope

- The website and the wallet app in `site/`.
- Anything that could expose a key, a recovery phrase or a password, or make a user sign something other than what the review screen shows.

## Never

PRISM will never ask for your recovery words, private key or password outside the app, and never in a DM.
