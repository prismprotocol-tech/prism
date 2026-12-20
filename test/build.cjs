// Compiles contracts/PQVault.sol and contracts/test/TestToken.sol with solc-js.
// Settings match the deployed vault: viaIR, optimizer 200 runs, EVM cancun.
const solc = require('solc'), fs = require('fs'), path = require('path');
const C = path.join(__dirname, '..', 'contracts');
const files = { 'PQVault.sol': 'PQVault.sol', 'TestToken.sol': 'test/TestToken.sol' };
const sources = {};
for (const [k, f] of Object.entries(files)) sources[k] = { content: fs.readFileSync(path.join(C, f), 'utf8') };
const input = { language: 'Solidity', sources, settings: { viaIR: true, optimizer: { enabled: true, runs: 200 }, evmVersion: 'cancun', outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object'] } } } };
const imp = p => { try { return { contents: fs.readFileSync(path.join(C, p), 'utf8') } } catch { return { error: 'not found: ' + p } } };
const out = JSON.parse(solc.compile(JSON.stringify(input), { import: imp }));
const errs = (out.errors || []).filter(e => e.severity === 'error');
(out.errors || []).forEach(e => console.log(e.severity, e.formattedMessage.split('\n')[0]));
if (errs.length) process.exit(1);
const res = {};
for (const f of Object.keys(files)) for (const [n, c] of Object.entries(out.contracts[f] || {})) res[n] = { abi: c.abi, bytecode: c.evm.bytecode.object, runtimeSize: c.evm.deployedBytecode.object.length / 2 };
fs.writeFileSync(path.join(__dirname, 'build.json'), JSON.stringify(res));
for (const n in res) console.log(n, 'runtime bytes', res[n].runtimeSize);
