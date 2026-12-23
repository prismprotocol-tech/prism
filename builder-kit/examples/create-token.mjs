// Create your own token on PRISM Chain testnet with the built-in token module. Costs 0.1 PRISM.
// Run: PRISM_WORDS="..." node examples/create-token.mjs <SYMBOL> "<name>" <supply> [decimals]
import { PrismChain, TESTNET } from '../prism.mjs';
import { keysFromWords } from '../sign.mjs';
const [symbol, name, supply, decimals = '18'] = process.argv.slice(2);
if (!process.env.PRISM_WORDS || !symbol || !name || !supply) { console.log('Usage: PRISM_WORDS="..." node examples/create-token.mjs <SYMBOL> "<name>" <supply> [decimals]'); process.exit(1); }
const chain = new PrismChain(TESTNET), keys = keysFromWords(process.env.PRISM_WORDS);
const t = await chain.createToken({ keys, symbol, name, supply, decimals: Number(decimals) });
console.log(`Token ${symbol} created: ${t.token}`);
console.log(`In block ${t.height}. You hold the full supply.`);
