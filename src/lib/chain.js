import { BrowserProvider, Contract, JsonRpcProvider, toBeHex } from 'ethers';
import abi from './abi.json';
import { CONTRACT_ADDRESS, NETWORK } from './config.js';

const PAGE = 50;
const CHAIN_HEX = toBeHex(NETWORK.chainId).replace(/^0x0+/, '0x');
export const isDeployed = Boolean(CONTRACT_ADDRESS);
export const hasWallet = () => Boolean(window.ethereum);

let reader;
function read() {
  reader ??= new Contract(CONTRACT_ADDRESS, abi, new JsonRpcProvider(NETWORK.rpc, NETWORK.chainId, { staticNetwork: true }));
  return reader;
}

export async function loadTakes(account) {
  if (!isDeployed) return [];
  const total = Number(await read().total());
  const starts = Array.from({ length: Math.ceil(total / PAGE) }, (_, i) => i * PAGE);
  const pages = await Promise.all(starts.map(async (from) => {
    const [rows, mine] = await Promise.all([
      read().getTakes(from, PAGE),
      account ? read().votesOf(account, from, PAGE) : [],
    ]);
    return rows.map((r, i) => ({
      id: from + i, author: r.author, topic: Number(r.topic), take: r.take, counter: r.counter,
      votesTake: Number(r.votesTake), votesTwo: Number(r.votesTwo), reports: Number(r.reports),
      hidden: r.hidden, at: Number(r[8]), /* r.at is Array.prototype.at */ myVote: Number(mine[i] ?? 0),
    }));
  }));
  return pages.flat();
}
export const getCurator = () => read().curator();

export async function currentAccount() {
  if (!hasWallet()) return null;
  return (await window.ethereum.request({ method: 'eth_accounts' }))[0] ?? null;
}
export async function onRightChain() {
  return hasWallet() && Number(await window.ethereum.request({ method: 'eth_chainId' })) === NETWORK.chainId;
}
export async function switchChain() {
  try {
    await window.ethereum.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: CHAIN_HEX }] });
  } catch (e) {
    if (e.code !== 4902 && e.data?.originalError?.code !== 4902) throw e;
    await window.ethereum.request({
      method: 'wallet_addEthereumChain',
      params: [{ chainId: CHAIN_HEX, chainName: NETWORK.name, rpcUrls: [NETWORK.rpc], blockExplorerUrls: [NETWORK.explorer], nativeCurrency: NETWORK.currency }],
    });
  }
}
export async function connect() {
  if (!hasWallet()) throw new Error('NO_WALLET');
  const [account] = await window.ethereum.request({ method: 'eth_requestAccounts' });
  if (!(await onRightChain())) await switchChain();
  return account;
}

async function send(method, args, onSent) {
  if (!isDeployed) throw new Error('NOT_DEPLOYED');
  if (!(await onRightChain())) await switchChain();
  const signer = await new BrowserProvider(window.ethereum).getSigner();
  const tx = await new Contract(CONTRACT_ADDRESS, abi, signer)[method](...args);
  onSent?.(tx.hash);
  return tx.wait();
}
export async function postTake(topic, take, counter, onSent) {
  const receipt = await send('post', [topic, take, counter], onSent);
  const ev = receipt.logs.map((l) => read().interface.parseLog(l)).find((l) => l?.name === 'Posted');
  return Number(ev.args.id);
}
export const voteTake = (id, forTwo, onSent) => send('vote', [id, forTwo], onSent);
export const reportTake = (id, onSent) => send('report', [id], onSent);
export const hideTake = (id, onSent) => send('hide', [id], onSent);

const REVERTS = {
  OwnTake: 'You can’t vote on your own take.',
  AlreadyVoted: 'You already voted on this one. Votes are final.',
  AlreadyReported: 'You already reported this take.',
  TakeHidden: 'This take was removed by the curator.',
  BadLength: 'That take is too long.',
  NotCurator: 'Only the curator can hide takes.',
};
export function explain(e) {
  if (e.message === 'NO_WALLET') return 'You need MetaMask to post and vote.';
  if (e.message === 'NOT_DEPLOYED') return 'Take Two isn’t live on BOT Chain yet, so there is nowhere to send this.';
  if (e.code === 'ACTION_REJECTED' || e.code === 4001) return 'You cancelled it in your wallet. Nothing was sent.';
  if (e.code === 'INSUFFICIENT_FUNDS') return 'Not enough BOT in this wallet to pay for gas.';
  let name = e.revert?.name;
  const data = e.data?.data ?? e.data ?? e.error?.data?.data ?? e.error?.data ?? e.info?.error?.data?.data ?? e.info?.error?.data;
  if (!name && typeof data === 'string') { try { name = read().interface.parseError(data)?.name; } catch { /* not ours */ } }
  return REVERTS[name] ?? 'The transaction didn’t go through. Try again.';
}
