// Read PRISM Chain: height, validators and the latest blocks.
import { PrismChain } from '../prism.mjs';
const chain = new PrismChain();
const s = await chain.status();
console.log(`${s.chain} at block ${s.height}, quorum ${s.quorum}, min fee ${s.minFee} PRISM`);
for (const b of (await chain.blocks(5)).blocks) console.log(`#${b.height}  ${b.ntx} tx  ${new Date(b.time).toISOString()}`);
