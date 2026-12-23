// Get 10 free test PRISM on testnet (once per address per day).
// Run: node examples/faucet.mjs <your address>
import { PrismChain, TESTNET } from '../prism.mjs';
const [addr] = process.argv.slice(2);
if (!addr) { console.log('Usage: node examples/faucet.mjs <your address>'); process.exit(1); }
const r = await new PrismChain(TESTNET).faucet(addr);
console.log(`Faucet sent ${r.amount} test PRISM. tx ${r.hash.slice(0, 14)}…`);
