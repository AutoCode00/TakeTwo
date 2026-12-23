import * as chain from './lib/chain.js';
import { NETWORK } from './lib/config.js';
import { toast } from './ui.js';

export const state = { status: chain.isDeployed ? 'loading' : 'undeployed', takes: [], account: null, curator: null, wrongChain: false };
const subs = new Set();
export const now = () => Math.floor(Date.now() / 1000);
export const subscribe = (fn) => (subs.add(fn), () => subs.delete(fn));
export const emit = () => subs.forEach((fn) => fn(state));
export const isCurator = () => Boolean(state.account && state.curator && state.account.toLowerCase() === state.curator.toLowerCase());
export const isMine = (t) => Boolean(state.account && t.author.toLowerCase() === state.account.toLowerCase());

let last = '';
let seq = 0;
export async function refresh() {
  if (!chain.isDeployed) return;
  const mine = ++seq;
  try {
    const takes = await chain.loadTakes(state.account);
    state.curator ??= await chain.getCurator();
    if (mine !== seq) return; // a newer refresh (e.g. other account) is in flight
    const key = JSON.stringify([takes, state.account]);
    if (key === last && state.status === 'ready') return;
    last = key;
    Object.assign(state, { takes, status: 'ready' });
  } catch (e) {
    console.error(e);
    if (mine !== seq || state.status === 'ready') return; // keep showing what we have
    state.status = 'error';
  }
  emit();
}

async function syncWallet() {
  state.account = await chain.currentAccount();
  state.wrongChain = Boolean(state.account) && !(await chain.onRightChain());
  emit();
}
export async function init() {
  if (chain.hasWallet()) {
    await syncWallet().catch(console.error);
    window.ethereum.on?.('accountsChanged', () => syncWallet().then(refresh));
    window.ethereum.on?.('chainChanged', syncWallet);
  }
  refresh();
  setInterval(() => document.hidden || refresh(), 20000);
  document.addEventListener('visibilitychange', () => document.hidden || refresh());
}

/** Connects if needed and makes sure we are on BOT Chain. Returns false after telling the person why not. */
export async function ensureWallet() {
  if (!chain.hasWallet()) {
    toast('You need MetaMask to post and vote.', { kind: 'error', link: { href: 'https://metamask.io/download/', text: 'Install MetaMask' } });
    return false;
  }
  try {
    const before = state.account;
    state.account = await chain.connect();
    state.wrongChain = false;
    emit();
    if (before !== state.account) await refresh();
    return true;
  } catch (e) {
    await syncWallet().catch(() => {});
    toast(e.code === 4001 ? 'Connection cancelled.' : `Couldn’t switch to ${NETWORK.name}. Try again.`, { kind: 'error' });
    return false;
  }
}
