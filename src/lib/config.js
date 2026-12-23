import { NETWORKS } from './networks.js';
const env = import.meta.env ?? {};

// The one place the deployed mainnet address lives. Empty until TakeTwo is deployed.
export const CONTRACT_ADDRESS = env.VITE_CONTRACT_ADDRESS || '';

export const NETWORK = { ...NETWORKS[env.VITE_NETWORK || 'mainnet'] };
if (env.VITE_RPC_URL) NETWORK.rpc = env.VITE_RPC_URL;
export const WORKER_URL = (env.VITE_WORKER_URL || '').replace(/\/$/, '');
export const explorerAddress = () => `${NETWORK.explorer}/address/${CONTRACT_ADDRESS}`;

// Shown in the footer only when filled in.
export const CONTACT = { telegram: '', email: '' };
export const LINKS = {
  botchain: 'https://botchain.ai',
  docs: 'https://www.botchain.ai/en/help-center',
  faucet: 'https://faucet.botchain.ai/',
  metamask: 'https://metamask.io/download/',
};
