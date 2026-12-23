import gsap from 'gsap';
import { TOPICS, badges, revealed, share, votes, winner } from './lib/logic.js';
import { NETWORK } from './lib/config.js';
import * as chain from './lib/chain.js';
import { ensureWallet, isCurator, isMine, now, refresh, state } from './store.js';
import { ago, esc, href, icon, mic, plural, reduced, short, toast } from './ui.js';

const BADGE = { first: '🎤 First take', hundred: '🔥 100 votes', weekly: '🏆 Weekly #1', comeback: '↩ Best comeback' };
const pending = new Map(); // id -> { label, hash }

/** The two sides. Also used, with sample data, on the home page. */
export function sides(t, { show, buttons, voted = 0 }) {
  const s = share(t);
  const win = show ? winner(t) : null;
  const side = (key, who, name, text) => `
    <div class="side ${key} ${win === key ? 'won' : ''}">
      <div class="side-top">${mic(who)}<span>${name}</span>${voted === (key === 'take' ? 1 : 2) ? `<em>${icon.check}Your vote</em>` : ''}</div>
      <p>${esc(text)}</p>
      ${buttons ? `<button class="btn vote" data-vote="${key}">Vote ${name}</button>` : ''}
    </div>`;
  return `<div class="sides">${side('take', 'tic', 'Take', t.take)}${side('two', 'toc', 'Take Two', t.counter)}</div>
    ${show ? `<div class="result" role="img" aria-label="Take ${s.take}%, Take Two ${s.two}%"><b>${votes(t) ? s.take + '%' : '–'}</b><div class="bar"><i style="transform:scaleX(${votes(t) ? s.take / 100 : 0.5})"></i></div><b>${votes(t) ? s.two + '%' : '–'}</b></div>` : ''}`;
}

export function card(t, { full = false } = {}) {
  if (t.hidden) return `<article class="card gone" data-id="${t.id}"><p>Removed by curator</p></article>`;
  const time = now();
  const show = revealed(t, time);
  const mine = isMine(t);
  const wait = pending.get(t.id);
  const canVote = !t.myVote && !mine;
  const n = votes(t);
  let note = plural(n, 'vote');
  if (!show) note = mine ? 'Your take. Results open 24h after posting.' : 'Vote to see the result';
  return `<article class="card ${full ? 'full' : ''} ${wait ? 'busy' : ''}" data-id="${t.id}">
    <header><span class="topic">${TOPICS[t.topic]}</span><span>${short(t.author)}</span><time>${ago(t.at, time)}</time>
      <span class="badges">${badges(t, state.takes, time).map((b) => `<span>${BADGE[b]}</span>`).join('')}</span></header>
    ${sides(t, { show, buttons: canVote, voted: t.myVote })}
    <footer>${wait
      ? `<span class="wait">${esc(wait.label)}</span>${wait.hash ? `<a href="${NETWORK.explorer}/tx/${wait.hash}" target="_blank" rel="noopener">View transaction ${icon.out}</a>` : ''}`
      : `<span>${note}</span><span class="acts">${isCurator() ? `<button data-act="hide">Hide${t.reports ? ` (${plural(t.reports, 'report')})` : ''}</button>` : ''}${mine ? '' : `<button data-act="report">${icon.flag}Report</button>`}${full ? `<button data-act="share">${icon.down}Share card</button>` : `<a href="${href(`/t/${t.id}`)}" data-link>Open ${icon.arrow}</a>`}</span>`}</footer>
  </article>`;
}

/** One delegated listener per container handles voting, reporting, hiding and sharing. */
export function wireCards(root, rerender) {
  const find = (id) => state.takes.find((t) => t.id === id);
  const el = (id) => root.querySelector(`.card[data-id="${id}"]`);

  async function run(id, label, send, done, blocked) {
    if (pending.has(id) || !(await ensureWallet())) return;
    const why = blocked?.(find(id)); // connecting may have revealed whose take this is
    if (why) { rerender(id); return toast(why, { kind: 'error' }); }
    pending.set(id, { label: 'Confirm in your wallet…' });
    rerender(id);
    try {
      await send((hash) => { pending.set(id, { label, hash }); rerender(id); });
      pending.delete(id);
      await done();
    } catch (e) {
      console.error(e);
      pending.delete(id);
      toast(chain.explain(e), { kind: 'error' });
      rerender(id);
      refresh();
    }
  }

  function vote(id, two) {
    run(id, 'Recording your vote on BOT Chain…', (cb) => chain.voteTake(id, two, cb), async () => {
      const t = find(id);
      if (!t.myVote) { t.myVote = two ? 2 : 1; t[two ? 'votesTwo' : 'votesTake']++; }
      rerender(id);
      celebrate(el(id), t);
      setTimeout(refresh, 2000); // let the bar finish before the feed redraws
    }, (t) => (isMine(t) ? 'You can’t vote on your own take.' : t.myVote ? 'You already voted on this one. Votes are final.' : ''));
  }

  root.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-vote],[data-act]');
    const c = b?.closest('.card[data-id]');
    if (!c) return;
    const id = Number(c.dataset.id);
    if (b.dataset.vote) return vote(id, b.dataset.vote === 'two');
    if (b.dataset.act === 'report') return run(id, 'Sending your report…', (cb) => chain.reportTake(id, cb), async () => { toast('Reported. The curator will take a look.'); await refresh(); rerender(id); });
    if (b.dataset.act === 'hide') return run(id, 'Hiding this take…', (cb) => chain.hideTake(id, cb), async () => { find(id).hidden = true; rerender(id); refresh(); });
    if (b.dataset.act === 'share') {
      b.disabled = true;
      try { await (await import('./share.js')).downloadCard(find(id), revealed(find(id), now())); } catch (err) { console.error(err); toast('Couldn’t make the image. Try again.', { kind: 'error' }); }
      b.disabled = false;
    }
  });
}

/** The bar slides from 50/50 to the new split and the leading mic spins once. */
export function celebrate(el, t) {
  if (!el || reduced()) return;
  gsap.from(el.querySelector('.bar i'), { scaleX: 0.5, duration: 1.1, ease: 'expo.out' });
  gsap.from(el.querySelector('.result'), { opacity: 0, duration: 0.4 });
  gsap.fromTo(el.querySelector('.mic.tic .mic-head'), { rotation: 0 }, { rotation: 12, svgOrigin: '32 58', yoyo: true, repeat: 1, duration: 0.3 });
  gsap.fromTo(el.querySelector('.mic.toc .mic-head'), { rotation: 0 }, { rotation: -12, svgOrigin: '32 58', yoyo: true, repeat: 1, duration: 0.3 });
  const w = winner(t);
  if (w) gsap.fromTo(el.querySelector(`.side.${w} .mic`), { rotationY: 0 }, { rotationY: 360, duration: 0.9, delay: 0.6, ease: 'power3.inOut' });
}
