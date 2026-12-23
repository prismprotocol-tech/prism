// Send PRISM on PRISM Chain. Reads your 24 words from the PRISM_WORDS environment variable.
// Never put your words in code or share them. Test on testnet first.
// Run: PRISM_WORDS="..." node examples/send.mjs <to> <amount> [memo] [testnet]
import { PrismChain, MAINNET, TESTNET } from '../prism.mjs';
import { keysFromWords } from '../sign.mjs';
const [to, amount, memo = '', net] = process.argv.slice(2);
if (!process.env.PRISM_WORDS || !to || !amount) { console.log('Usage: PRISM_WORDS="..." node examples/send.mjs <to> <amount> [memo] [testnet]'); process.exit(1); }
const chain = new PrismChain(net === 'testnet' ? TESTNET : MAINNET);
const hash = await chain.send({ keys: keysFromWords(process.env.PRISM_WORDS), to, amount, memo });
console.log('Sent:', hash);
