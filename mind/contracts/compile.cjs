const solc=require('/tmp/claude-0/s/116703856019/scratchpad/solcw2/node_modules/solc');const fs=require('fs');
const input={language:'Solidity',sources:{'LumenModel.sol':{content:fs.readFileSync(__dirname+'/LumenModel.sol','utf8')}},settings:{evmVersion:'cancun',optimizer:{enabled:true,runs:200},outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}};
const out=JSON.parse(solc.compile(JSON.stringify(input)));if(out.errors)for(const e of out.errors)console.log(e.severity,e.formattedMessage);
const c=out.contracts['LumenModel.sol'].LumenModel;fs.writeFileSync(__dirname+'/LumenModel.json',JSON.stringify({abi:c.abi,bytecode:'0x'+c.evm.bytecode.object}));console.log('bytes',c.evm.bytecode.object.length/2);
