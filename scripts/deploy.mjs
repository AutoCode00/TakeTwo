// DEPLOYER_KEY=0x... npm run deploy:contract -- testnet|mainnet
// The deployer becomes the curator (the only wallet able to hide takes).
import { readFileSync } from 'node:fs';
import { ContractFactory, JsonRpcProvider, Wallet, formatEther } from 'ethers';
import { NETWORKS } from '../src/lib/networks.js';

const net = NETWORKS[process.argv[2]];
if (!net) throw new Error('Pass a network: testnet or mainnet');
if (!process.env.DEPLOYER_KEY) throw new Error('Set DEPLOYER_KEY');
const { abi, bytecode } = JSON.parse(readFileSync(new URL('../contracts/build/TakeTwo.json', import.meta.url)));
const provider = new JsonRpcProvider(net.rpc);
const { chainId } = await provider.getNetwork();
if (Number(chainId) !== net.chainId) throw new Error(`RPC says chain ${chainId}, expected ${net.chainId}`);
const wallet = new Wallet(process.env.DEPLOYER_KEY, provider);
console.log('deployer', wallet.address, 'balance', formatEther(await provider.getBalance(wallet.address)));
const contract = await new ContractFactory(abi, bytecode, wallet).deploy();
await contract.waitForDeployment();
console.log(`TakeTwo on ${net.name}: ${await contract.getAddress()}`);
console.log('Put this address in src/lib/config.js');
