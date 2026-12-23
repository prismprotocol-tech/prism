// Call a contract (write), then read it back for free.
// Run: PRISM_WORDS="..." node examples/call-counter.mjs <contract address>
import { PrismChain, TESTNET, fn } from '../prism.mjs';
import { keysFromWords } from '../sign.mjs';
const [to] = process.argv.slice(2);
if (!process.env.PRISM_WORDS || !to) { console.log('Usage: PRISM_WORDS="..." node examples/call-counter.mjs <contract>'); process.exit(1); }
const chain = new PrismChain(TESTNET), keys = keysFromWords(process.env.PRISM_WORDS);
const r = await chain.call({ keys, to, data: await fn('bump()') });
console.log(`bump(): ${r.status} in block ${r.height}, fee ${r.fee} PRISM`);
console.log(`count() = ${BigInt(await chain.read({ to, data: await fn('count()') }))}`);
