# Take Two

Every hot take deserves a comeback. Post a light-hearted opinion, AI argues the other side, and the community votes on BOT Chain for whoever argued better.

**Mainnet contract:** not deployed yet. Add the address here and in `src/lib/config.js` after deploying.

| Part | Where |
| --- | --- |
| Contract | `contracts/TakeTwo.sol` (Solidity 0.8.28, `evmVersion` paris) |
| AI Worker | `worker/` (Cloudflare Worker, Claude) |
| Site and app | `src/` (Vite, ethers v6, GSAP) |

## Run it

```sh
npm install && npm install --prefix worker
npm test
npm run dev
```

Without a contract address the feed says it isn't live yet. Local overrides go in `.env.local`: `VITE_NETWORK=testnet`, `VITE_CONTRACT_ADDRESS`, `VITE_RPC_URL`, `VITE_WORKER_URL`.

## Go live

1. **Worker.** In `worker/`: `npx wrangler secret put ANTHROPIC_API_KEY`, then `npx wrangler deploy`. Add your domain to `ALLOWED_ORIGINS` in `wrangler.toml`, and put the Worker URL in `WORKER_URL` in `src/lib/config.js`.
2. **Testnet.** `DEPLOYER_KEY=0x… npm run deploy:contract -- testnet` (or paste the contract into Remix with EVM version *paris*). Try it with `VITE_NETWORK=testnet`.
3. **Mainnet.** `DEPLOYER_KEY=0x… npm run deploy:contract -- mainnet`. The deploying wallet becomes the **curator**, permanently, so choose it carefully. Put the address in `CONTRACT_ADDRESS` in `src/lib/config.js`.
4. **Site.** In the repository settings, set Pages to deploy from *GitHub Actions*, then push to `main`. A custom domain is set on the same page.
5. **Footer.** Fill in `CONTACT` in `src/lib/config.js`.

| | Chain ID | RPC | Explorer |
| --- | --- | --- | --- |
| BOT Chain | 677 | https://rpc.botchain.ai | https://scan.botchain.ai |
| Testnet | 968 | https://rpc.bohr.life | https://scan.bohr.life |

## Good to know

- Limits are in **bytes** (140 for a take, 400 for a counter), so accents and emoji count for more than one.
- Results are hidden by the site until you vote or 24h pass. The chain itself is public, so anyone can still read them there.
- The AI check runs in the Worker. Someone calling the contract directly can skip it; that is what Report and the curator's Hide are for.
- Weeks are `timestamp / 7 days`, so a new one starts every Thursday at 00:00 UTC.
