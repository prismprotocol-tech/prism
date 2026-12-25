# PRISM contracts on Robinhood Chain

Source and tests for the PRISM contracts deployed on Robinhood Chain mainnet.
Each contract's source is also verified on the Robinhood Chain explorer.

| Contract | Folder | Mainnet address |
|---|---|---|
| PrismBridge | `bridge/` | `0xdD134CE2CdA476ba93Db142Dde4fccf8c25f13a0` |
| PrismStaking | `staking/` | `0xd39F4D67BE110FfB95689432f2a76fE1f48c4b52` |
| PrismCredit | `compute/` | `0x7098D97d56f327A82ee8aBD92E136273fdA5182D` |
| ComputeEscrow | `compute/` | `0x33c0341be684d4C0abCC1a79aA3aC981736f915d` |

PRISM token: `0x5fd0489393f1219c36d24df9452a1016b03919ed`

## Run the tests

Needs Node.js 20 or newer. In any folder:

```
npm install
npm test
```

Compiler settings: solc 0.8.28, viaIR, optimizer 200 runs, EVM cancun.
The compiled runtime size of each contract matches the code deployed at the address above.

## What the owner can and cannot do

**PrismStaking.** Stakers can unstake and claim at any time. The owner can add NVDA reward rounds (`addReward`), change the payout length between rounds (`setDuration`), stop a running round (`stopRound`), pause new stakes (`pauseStaking`), and take back NVDA that no staker has earned yet (`withdrawKept`). The owner can never touch staked PRISM or rewards already earned by stakers. Note: an older comment at the top of the deployed source says unearned rewards never go back to the team; the code above (`withdrawKept`) is what actually runs.

**PrismBridge.** `lock` holds PRISM on Robinhood Chain and PRISM Chain mints the same amount. `release` pays out only when at least 3 of the 4 validator ML-DSA-44 signatures check out on chain. The owner can only pause and set daily limits; it cannot move locked PRISM.

**ComputeEscrow.** `cancelUnstarted` gives a full refund only before the operator marks the job as started.

## Not in this repository

The PRISM Chain node, the API server and the GPU rental service are not public.

License: MIT. `bridge/contracts/vendor` keeps its own license (see NOTICE.md).
