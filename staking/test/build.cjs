// Compiles PrismStaking.sol and the test token with solc-js (viaIR, optimizer 200, cancun).
const solc = require('solc'), fs = require('fs'), path = require('path');
const C = path.join(__dirname, '..', 'contracts');
const files = { 'PrismStaking.sol': 'PrismStaking.sol', 'TestToken.sol': 'test/TestToken.sol', 'TestNVDA.sol': 'test/TestNVDA.sol' };
const sources = {};
for (const [k, f] of Object.entries(files)) sources[k] = { content: fs.readFileSync(path.join(C, f), 'utf8') };
const input = { language: 'Solidity', sources, settings: { viaIR: true, optimizer: { enabled: true, runs: 200 }, evmVersion: 'cancun', outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object'] } } } };
const imp = p => { try { return { contents: fs.readFileSync(path.join(C, p), 'utf8') } } catch { return { error: 'not found: ' + p } } };
const out = JSON.parse(solc.compile(JSON.stringify(input), { import: imp }));
const errs = (out.errors || []).filter(e => e.severity === 'error');
(out.errors || []).forEach(e => console.log(e.severity, e.formattedMessage.split('\n').slice(0,3).join(' ')));
if (errs.length) process.exit(1);
const res = {};
for (const f of Object.keys(files)) for (const [n, c] of Object.entries(out.contracts[f] || {})) res[n] = { abi: c.abi, bytecode: c.evm.bytecode.object, runtimeSize: c.evm.deployedBytecode.object.length / 2 };
fs.writeFileSync(path.join(__dirname, 'build.json'), JSON.stringify(res));
for (const n in res) console.log(n, 'runtime bytes', res[n].runtimeSize);
