import { CONTACT, CONTRACT_ADDRESS, LINKS, NETWORK, explorerAddress } from './lib/config.js';
import { ensureWallet, state } from './store.js';
import { href, icon, logo, mic, short, toast } from './ui.js';

const link = (path, text, cls = '') => `<a href="${href(path)}" data-link class="${cls}">${text}</a>`;
const ext = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;

export const header = (announce) => `
  ${announce ? `<a class="announce" href="${href('/app?tab=board')}" data-link>New: Best comeback badge is live ${icon.arrow}</a>` : ''}
  <header class="nav"><nav aria-label="Main">
    <div class="nav-links">${link('/app', 'Feed')}${link('/app?tab=board', 'Leaderboard')}${link('/#how', 'How it works')}${link('/#faq', 'FAQ')}</div>
    ${link('/', `${logo}<span>Take Two</span>`, 'brand')}
    <div class="nav-acts"><button class="btn quiet" data-wallet></button>${link('/app?compose=1', 'Post a take', 'btn primary nav-post')}
      <button class="menu" aria-label="Menu" aria-expanded="false">${icon.menu}</button></div>
  </nav></header>`;

export function wireHeader(root) {
  const nav = root.querySelector('.nav');
  const wallet = nav.querySelector('[data-wallet]');
  const menu = nav.querySelector('.menu');
  menu.onclick = () => menu.setAttribute('aria-expanded', nav.classList.toggle('open'));
  nav.querySelector('.nav-links').onclick = () => { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); };
  wallet.onclick = async () => {
    if (state.account && !state.wrongChain) {
      await navigator.clipboard?.writeText(state.account);
      return toast('Address copied. Disconnect from inside MetaMask.');
    }
    ensureWallet();
  };
  const solid = () => nav.classList.toggle('solid', scrollY > 90);
  addEventListener('scroll', solid, { passive: true });
  solid();
  const draw = () => { wallet.textContent = !state.account ? 'Connect wallet' : state.wrongChain ? `Switch to ${NETWORK.name}` : short(state.account); };
  return { draw, off: () => removeEventListener('scroll', solid) };
}

export const footer = () => `
  <footer class="foot">
    <div class="verdict">
      <div class="stage-mic">${mic('tic')}</div>
      <div class="bench">
        <a class="seal" href="${LINKS.botchain}" target="_blank" rel="noopener" aria-label="BOT Chain website"><b>BOT</b><span>Chain</span></a>
        <p>Verdict recorded on BOT Chain<br><span class="mono">chain ID ${NETWORK.chainId}</span></p>
        ${CONTRACT_ADDRESS
          ? `<div class="contract"><button class="mono" data-copy aria-label="Copy contract address">TakeTwo · ${short(CONTRACT_ADDRESS)} ${icon.copy}</button>
             <a class="btn primary" href="${explorerAddress()}" target="_blank" rel="noopener">View on explorer ${icon.out}</a></div>`
          : '<p class="mono dim">Contract address appears here at launch</p>'}
        <dl class="foot-stats" hidden><div><dt>Takes</dt><dd data-s="takes"></dd></div><div><dt>Votes</dt><dd data-s="votes"></dd></div><div><dt>Comebacks won</dt><dd data-s="comebacks"></dd></div></dl>
      </div>
      <div class="stage-mic">${mic('toc')}</div>
    </div>
    <div class="cols">
      <div class="foot-brand">${logo}<p>Every take deserves<br>a comeback</p></div>
      <div><h3>Product</h3>${link('/app', 'Feed')}${link('/app?tab=board', 'Leaderboard')}${link('/app?compose=1', 'Post a take')}</div>
      <div><h3>Learn</h3>${link('/#how', 'How it works')}${link('/#rules', 'Rules')}${ext(LINKS.docs, 'BOT Chain docs')}${ext(LINKS.faucet, 'Faucet')}</div>
      ${CONTACT.telegram || CONTACT.email ? `<div><h3>Contact</h3>${CONTACT.telegram ? ext(CONTACT.telegram, 'Telegram') : ''}${CONTACT.email ? `<a href="mailto:${CONTACT.email}">Email</a>` : ''}</div>` : ''}
      <div><h3>Legal</h3>${link('/privacy', 'Privacy')}${link('/terms', 'Terms')}</div>
    </div>
    <p class="fine">© 2026 Take Two · friendly arguments only</p>
  </footer>`;

export function wireFooter(root) {
  root.querySelector('[data-copy]')?.addEventListener('click', async () => {
    await navigator.clipboard.writeText(CONTRACT_ADDRESS);
    toast('Contract address copied.');
  });
}
