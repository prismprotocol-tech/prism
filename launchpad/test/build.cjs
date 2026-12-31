// Compiles the Launchpad contracts and writes test/build.json (ABI + bytecode).
// Settings match the contracts deployed on PRISM Chain mainnet: solc 0.8.24, optimizer 200 runs, viaIR, evm paris.
const solc = require('solc'), fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'contracts'), out = {};
for (const file of ['Launchpad.sol', 'TokenInfo.sol']) {
  const input = { language: 'Solidity', sources: { [file]: { content: fs.readFileSync(path.join(dir, file), 'utf8') } },
    settings: { optimizer: { enabled: true, runs: 200 }, viaIR: true, evmVersion: 'paris', outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } } } };
  const o = JSON.parse(solc.compile(JSON.stringify(input)));
  const errs = (o.errors || []).filter(e => e.severity === 'error'); (o.errors || []).forEach(e => console.log(e.severity, e.formattedMessage.split('\n')[0]));
  if (errs.length) process.exit(1);
  for (const [n, c] of Object.entries(o.contracts[file])) { out[n] = { abi: c.abi, bytecode: '0x' + c.evm.bytecode.object }; console.log(n, c.evm.bytecode.object.length / 2, 'bytes'); }
}
fs.writeFileSync(path.join(__dirname, 'build.json'), JSON.stringify(out));
