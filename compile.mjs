// Compiles TakeTwo.sol (evmVersion paris) and writes the ABI + bytecode used by the app, tests and deploy script.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import solc from 'solc';

const root = new URL('../', import.meta.url);
const out = JSON.parse(solc.compile(JSON.stringify({
  language: 'Solidity',
  sources: { 'TakeTwo.sol': { content: readFileSync(new URL('contracts/TakeTwo.sol', root), 'utf8') } },
  settings: {
    evmVersion: 'paris',
    optimizer: { enabled: true, runs: 200 },
    outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } },
  },
})));
for (const e of out.errors ?? []) console.error(e.formattedMessage);
if (out.errors?.some((e) => e.severity === 'error')) process.exit(1);
const c = out.contracts['TakeTwo.sol'].TakeTwo;
mkdirSync(new URL('contracts/build/', root), { recursive: true });
writeFileSync(new URL('contracts/build/TakeTwo.json', root), JSON.stringify({ compiler: solc.version(), evmVersion: 'paris', abi: c.abi, bytecode: '0x' + c.evm.bytecode.object }, null, 1) + '\n');
writeFileSync(new URL('src/lib/abi.json', root), JSON.stringify(c.abi) + '\n');
console.log('compiled with', solc.version(), '-', c.evm.bytecode.object.length / 2, 'bytes');
