// Deploy a Solidity contract (contracts/Counter.sol) to PRISM Chain testnet.
// Run: PRISM_WORDS="..." node examples/deploy-counter.mjs
import fs from 'node:fs';
import { PrismChain, TESTNET, word } from '../prism.mjs';
import { keysFromWords } from '../sign.mjs';
if (!process.env.PRISM_WORDS) { console.log('Usage: PRISM_WORDS="..." node examples/deploy-counter.mjs'); process.exit(1); }
const { bytecode } = JSON.parse(fs.readFileSync(new URL('../contracts/Counter.json', import.meta.url)));
const chain = new PrismChain(TESTNET), keys = keysFromWords(process.env.PRISM_WORDS);
const d = await chain.deploy({ keys, bytecode, args: word(41), gas: 1_000_000 });
console.log(`Counter deployed at ${d.contract}`);
console.log(`Block ${d.height}, gas used ${d.gasUsed}, fee ${d.fee} PRISM`);
