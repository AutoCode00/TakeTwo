import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { card, wireCards } from '../card.js';
import { mountComposer } from '../composer.js';
import { TOPICS, comeback, feed, leaderboard, votes } from '../lib/logic.js';
import { now, refresh, state } from '../store.js';
import { esc, href, icon, plural, reduced, short } from '../ui.js';

gsap.registerPlugin(Flip);
export const name = 'app';
export const title = () => 'Feed · Take Two';

const topics = (cls) => `<div class="topics ${cls}" role="group" aria-label="Filter by topic"><button data-topic="">All topics</button>${TOPICS.map((t, i) => `<button data-topic="${i}">${t}</button>`).join('')}</div>`;
export const html = () => `
  <h1 class="vh">Take Two feed</h1>
  <div class="app-tabs" role="group" aria-label="View"><button data-tab="feed">Feed</button><button data-tab="board">Leaderboard</button></div>
  <div class="scrim" data-close></div>
  <aside class="left" aria-label="Post a take"><button class="sheet-close" data-close aria-label="Close">${icon.close}</button><div class="composer panel"></div>${topics('desk')}</aside>
  <section class="mid" aria-label="Feed"><div class="sorts" role="group" aria-label="Sort"><button data-sort="trending">Trending</button><button data-sort="new">New</button></div>${topics('mob')}<div class="feed"></div></section>
  <aside class="right panel" aria-label="Weekly leaderboard"></aside>
  <button class="btn primary fab" data-open>Post a take</button>`;

export function mount(el) {
  const list = el.querySelector('.feed');
  const board = el.querySelector('.right');
  const left = el.querySelector('.left');
  const f = { sort: 'trending', topic: null };
  let order = null; // keep cards where they are while you read; re-rank only when you ask

  const sheet = (on) => {
    el.classList.toggle('sheet-open', on);
    if (on) left.querySelector('textarea')?.focus();
  };
  const tab = (t) => {
    el.dataset.tab = t;
    el.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tab === t));
  };

  const composer = mountComposer(el.querySelector('.composer'), {
    onPosted(id) {
      sheet(false);
      Object.assign(f, { sort: 'new', topic: null });
      order = null;
      update();
      const c = list.querySelector(`[data-id="${id}"]`);
      c?.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' });
      if (c && !reduced()) gsap.from(c.querySelectorAll('.side'), { x: (i) => (i ? 40 : -40), opacity: 0, duration: 0.8, ease: 'expo.out' });
    },
  });

  function drawFeed() {
    if (state.status !== 'ready') {
      const msg = {
        loading: '<div class="skeleton"></div><div class="skeleton"></div>',
        undeployed: '<p class="empty"><b>Take Two isn’t live on BOT Chain yet.</b>The feed opens as soon as the contract is deployed. You can already try the composer.</p>',
        error: '<p class="empty"><b>Couldn’t reach BOT Chain.</b><button class="btn quiet" data-retry>Try again</button></p>',
      };
      list.innerHTML = msg[state.status];
      return;
    }
    const ranked = feed(state.takes, f, now());
    if (order) {
      const pos = new Map(order.map((id, i) => [id, i]));
      ranked.sort((a, b) => (pos.get(a.id) ?? -1) - (pos.get(b.id) ?? -1));
    }
    order = ranked.map((t) => t.id);
    list.innerHTML = ranked.map((t) => card(t)).join('') || `<p class="empty"><b>No takes here yet.</b>Post the first one and see what Toc says.</p>`;
  }

  function drawBoard() {
    const lb = leaderboard(state.takes, now());
    const row = (t, n) => `<li><a href="${href(`/t/${t.id}`)}" data-link><span>${esc(t.take)}</span><b>${n}</b></a></li>`;
    const sec = (h, rows, none) => `<h3>${h}</h3>${rows.length ? `<ol>${rows.join('')}</ol>` : `<p class="dim">${none}</p>`}`;
    board.innerHTML = `<h2>This week</h2>
      ${sec('Most voted', lb.top.slice(0, 5).map((t) => row(t, plural(votes(t), 'vote'))), 'No votes yet this week.')}
      ${sec('Best comeback', lb.comebacks.slice(0, 5).map((t) => row(t, `+${comeback(t)}`)), 'Comebacks show up once you’ve voted, or after 24h.')}
      ${sec('Top posters', lb.posters.slice(0, 5).map((p) => `<li><div><span class="mono">${short(p.author)}</span><b>${plural(p.votes, 'vote')}</b></div></li>`), 'Nobody yet.')}`;
  }

  function update() {
    el.querySelectorAll('[data-sort]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.sort === f.sort));
    el.querySelectorAll('[data-topic]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.topic === String(f.topic ?? '')));
    drawFeed();
    drawBoard();
  }

  function refilter(change) {
    Object.assign(f, change);
    order = null;
    if (reduced()) return update();
    const before = Flip.getState(list.querySelectorAll('.card'));
    update();
    Flip.from(before, { targets: list.querySelectorAll('.card'), duration: 0.55, ease: 'power3.inOut', onEnter: (n) => gsap.fromTo(n, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5 }) });
  }

  el.addEventListener('click', (e) => {
    const b = e.target.closest('button, .scrim');
    if (!b) return;
    if (b.dataset.sort) refilter({ sort: b.dataset.sort });
    if (b.dataset.topic !== undefined) {
      const topic = b.dataset.topic === '' ? null : Number(b.dataset.topic);
      if (topic !== null) composer.setTopic(topic);
      refilter({ topic });
    }
    if (b.dataset.tab) tab(b.dataset.tab);
    if ('open' in b.dataset) sheet(true);
    if ('close' in b.dataset) sheet(false);
    if ('retry' in b.dataset) { state.status = 'loading'; update(); refresh(); }
  });
  const esckey = (e) => e.key === 'Escape' && sheet(false);
  addEventListener('keydown', esckey);
  wireCards(list, (id) => {
    const t = state.takes.find((x) => x.id === id);
    const old = list.querySelector(`[data-id="${id}"]`);
    if (t && old) old.outerHTML = card(t);
    drawBoard();
  });

  return {
    update,
    navigate(q) {
      tab(q.get('tab') === 'board' ? 'board' : 'feed');
      if (q.get('tab') === 'board') board.scrollIntoView({ block: 'nearest' });
      if (q.has('topic')) { const i = Number(q.get('topic')); if (TOPICS[i]) { composer.setTopic(i); refilter({ topic: i }); } }
      if (q.has('compose')) sheet(true);
    },
    destroy() { removeEventListener('keydown', esckey); },
  };
}
