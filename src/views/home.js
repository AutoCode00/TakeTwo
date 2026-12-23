import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { celebrate, sides } from '../card.js';
import { mountLens } from '../lens.js';
import { mountSpark } from '../spark.js';
import { TOPICS, comeback, feed, leaderboard, stats, votes } from '../lib/logic.js';
import { NETWORK } from '../lib/config.js';
import { now, state } from '../store.js';
import { MIC_PATHS, esc, fmt, href, icon, mic, plural, reduced, short } from '../ui.js';

gsap.registerPlugin(ScrollTrigger, SplitText);
export const name = 'home';
export const title = () => 'Take Two: every take deserves a comeback';

const SAMPLES = [
  ['Pineapple belongs on pizza.', 'So does regret, and that’s also sweet and hard to pick off.'],
  ['Cereal is soup.', 'Then a wet sandwich is a stew, and nobody wins.'],
  ['Dark mode is overrated.', 'Said someone who has never opened a white page at 2am.'],
];
const DEMO = { take: 'Pineapple belongs on pizza. Sweet, salty and hot is the whole point of dinner.', counter: 'Pizza spent centuries perfecting cheese, tomato and bread, and you handed it a fruit cup. Sweet and salty is lovely, which is why we invented dessert and let it wait its turn.', votesTake: 46, votesTwo: 54 };

const STAGES = [
  ['Write', 'Say it in 140 characters. Pick a topic: food, tech, movies, life or Web3.', '<div class="m-field">Mornings are a scam.<i></i></div><div class="m-chips"><span>Food</span><span>Tech</span><span class="on">Life</span><span>Web3</span></div>'],
  ['Check', 'AI makes sure it’s a fun one. Politics, religion and real people get a friendly no.', `<ul class="m-list"><li>${icon.check}Fun topic</li><li>${icon.check}Nobody gets hurt</li><li>${icon.check}Actually an opinion</li></ul>`],
  ['Argue', 'Tic sharpens your case. Toc writes the strongest friendly counter.', `<div class="m-duo"><div>${mic('tic')}<p>Nothing good starts with an alarm.</p></div><div>${mic('toc')}<p>Breakfast does. So does having the whole kitchen to yourself.</p></div></div>`],
  ['Post', 'One transaction puts both sides on BOT Chain, side by side, for good.', `<div class="m-tx"><p class="mono">post(topic, take, counter)</p><dl><div><dt>Network</dt><dd>${NETWORK.name}</dd></div><div><dt>Chain ID</dt><dd>${NETWORK.chainId}</dd></div><div><dt>Cost</dt><dd>Gas only</dd></div></dl></div>`],
  ['Vote', 'One wallet, one vote, final. The result stays hidden until you’ve picked a side.', '<div class="m-vote"><span>Vote Take</span><span>Vote Take Two</span></div><p class="m-note">Vote to see the result</p>'],
  ['Rank', 'Every week the most-voted takes and the best comebacks top the board.', '<ol class="m-rank"><li>Most voted</li><li>Best comeback</li><li>Top posters</li></ol>'],
];
const stagePanel = (i) => `<div class="stage-panel s${i}" aria-hidden="true">${STAGES[i][2]}</div>`;

const FAQ = [
  ['Do I need a wallet to read?', 'No. The feed is open to everyone. Results appear once a take is 24 hours old, or as soon as you vote.'],
  ['What does it cost?', 'Only BOT Chain’s gas fee, paid in BOT. There’s no token, no reward and no account.'],
  ['Can I change my vote?', 'No. One wallet gets one vote per take, and it’s final. You can’t vote on your own take.'],
  ['Who writes the counter?', 'AI does. You can edit your own side, and ask for one new counter if the first one misses.'],
  ['What if a take crosses the line?', 'Use Report on the card. The curator reviews reports and can hide the take from the site.'],
];

export const html = () => `
  <section class="hero" aria-label="Introduction"><div class="hero-stick">
    <canvas class="lens" aria-hidden="true"></canvas>
    <div class="say tic-say" aria-hidden="true">${mic('tic')}<p></p></div>
    <div class="say toc-say" aria-hidden="true">${mic('toc')}<p></p></div>
    <div class="hero-in">
      <h1>Every take deserves <span>a comeback</span></h1>
      <p>Post it. Let AI argue back.<br>Let BOT Chain decide.</p>
      <div class="btns"><a class="btn primary" href="${href('/app?compose=1')}" data-link>Post a take</a><a class="btn quiet" href="${href('/app')}" data-link>See the feed</a></div>
    </div>
  </div></section>

  <section class="meet wrap"><div class="head"><h2>Meet Take Two</h2><p>Tic argues for you. Toc argues back.<br>Pick a side to see how a vote feels.</p></div>
    <div class="card demo"><header><span class="topic">Food</span><span>Example take</span></header><div class="demo-sides"></div></div></section>

  <section class="how wrap" id="how"><h2>From hot take to final verdict</h2>
    <div class="how-grid"><ol class="stages"><span class="rail" aria-hidden="true"><i></i></span>${STAGES.map(([n, d], i) => `<li data-i="${i}"><h3>${n}</h3><p>${d}</p>${stagePanel(i)}</li>`).join('')}</ol>
    <div class="how-panel" aria-hidden="true">${STAGES.map((_, i) => stagePanel(i)).join('')}</div></div></section>

  <section class="topic-sec wrap"><h2>Pick your fight</h2><div class="topic-list"></div></section>

  <section class="comebacks"><div class="wrap"><h2>Best comebacks this week</h2><div class="cb-list"></div></div></section>

  <section class="numbers wrap"><h2>Trusted by the builders who argue for fun</h2><dl><div><dd data-n="takes">–</dd><dt>takes posted</dt></div><div><dd data-n="votes">–</dd><dt>votes cast</dt></div><div><dd data-n="comebacks">–</dd><dt>comebacks won</dt></div></dl><p class="dim numbers-note"></p></section>

  <section class="rules" id="rules"><div class="wrap"><div><h2>Keep it fun</h2>
    <ul><li>No politics, religion or real people.</li><li>Friendly counters only. Argue with the take, never the person.</li><li>One wallet, one vote.</li><li>Seen something off? Hit Report.</li></ul></div>
    <div id="faq"><h3>Questions</h3>${FAQ.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div></section>

  <section class="close wrap"><canvas class="close-spark" aria-hidden="true"></canvas><h2>Get started with Take Two</h2><p>You bring the opinion. Toc is already disagreeing.</p><div class="btns"><a class="btn primary" href="${href('/app?compose=1')}" data-link>Post a take</a><a class="btn quiet" href="${href('/app')}" data-link>Browse the feed</a></div></section>`;

export function mount(el) {
  const $ = (s) => el.querySelector(s);
  const lens = mountLens($('.lens'), () => [$('.hero-in').offsetWidth, $('.hero-in').offsetHeight]);
  const unspark = mountSpark($('.close-spark'), (w, h) => {
    const k = Math.min(h / 96, w < 700 ? 2.2 : 4.6);
    const y = (h - 88 * k) / 2;
    const at = (x, color) => MIC_PATHS.map((d) => ({ d, x, y, scale: k, color }));
    const inset = Math.max(0, w * 0.04);
    return w < 700 ? [] : [...at(inset, '194,234,224'), ...at(w - inset - 64 * k, '240,196,204')];
  });
  let dead = false;

  // demo card
  const demo = { ...DEMO, picked: 0 };
  const drawDemo = () => { $('.demo-sides').innerHTML = sides(demo, { show: demo.picked > 0, buttons: !demo.picked, voted: demo.picked }) + `<footer><span>${demo.picked ? 'That’s it. On the real thing, votes are final.' : 'Vote to see the result'}</span>${demo.picked ? '<button class="text" data-reset>Try again</button>' : ''}</footer>`; };
  $('.demo').addEventListener('click', (e) => {
    const v = e.target.closest('[data-vote]')?.dataset.vote;
    if (v) {
      demo.picked = v === 'two' ? 2 : 1;
      demo.votesTake = DEMO.votesTake + (v === 'take'); demo.votesTwo = DEMO.votesTwo + (v === 'two');
      drawDemo();
      celebrate($('.demo'), demo);
    }
    if (e.target.closest('[data-reset]')) { demo.picked = 0; drawDemo(); }
  });
  drawDemo();

  // Tic and Toc trade lines in the hero
  const [ticP, tocP] = [$('.tic-say p'), $('.toc-say p')];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function type(p, text) {
    p.textContent = '';
    for (const ch of text) { if (dead) return; p.textContent += ch; await wait(26); }
  }
  (async () => {
    if (reduced()) { [ticP.textContent, tocP.textContent] = SAMPLES[0]; return; }
    await wait(1600);
    for (let i = 0; !dead; i = (i + 1) % SAMPLES.length) {
      tocP.textContent = '';
      await type(ticP, SAMPLES[i][0]);
      await wait(500);
      await type(tocP, SAMPLES[i][1]);
      await wait(4200);
    }
  })();

  const ctx = gsap.context(() => {
    const items = gsap.utils.toArray('.stages > li', el);
    const panels = gsap.utils.toArray('.how-panel .stage-panel', el);
    const activate = (i) => {
      items.forEach((x, n) => x.classList.toggle('on', n === i));
      panels.forEach((x, n) => x.classList.toggle('on', n === i));
    };
    activate(0);
    items.forEach((li, i) => ScrollTrigger.create({ trigger: li, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => s.isActive && activate(i) }));
    if (reduced()) return;

    gsap.to(lens.state ?? {}, { intro: 1, duration: 2.4, ease: 'power2.out' });
    gsap.from('.tic-say', { opacity: 0, duration: 1, delay: 0.7 });
    gsap.from('.toc-say', { opacity: 0, duration: 1, delay: 1.2 });
    gsap.from('.hero-in > p, .hero-in .btns', { opacity: 0, y: 12, duration: 1, delay: 0.7, stagger: 0.12, ease: 'expo.out' });
    gsap.to(lens.state ?? {}, { dive: 1, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: true } });
    gsap.fromTo('.hero-in', { opacity: 1, scale: 1 }, { opacity: 0, scale: 1.12, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '.hero', start: 'top top', end: () => `+=${innerHeight * 0.42}`, scrub: true } });
    gsap.fromTo('.say p, .say .mic', { opacity: 1 }, { opacity: 0, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '.hero', start: 'top top', end: () => `+=${innerHeight * 0.25}`, scrub: true } });
    gsap.fromTo('.rail i', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.stages', start: 'top 55%', end: 'bottom 55%', scrub: 0.4 } });

    document.fonts.ready.then(() => dead || ctx.add(() => {
      const reveal = (h, opts) => {
        const split = SplitText.create(h, { type: 'words' });
        gsap.from(split.words, { opacity: 0, y: 14, filter: 'blur(10px)', duration: 0.9, stagger: 0.05, ease: 'power3.out', onComplete: () => split.revert(), ...opts });
      };
      reveal($('h1'), { duration: 1.4, stagger: 0.09 });
      gsap.utils.toArray('section:not(.hero) h2', el).forEach((h) => reveal(h, { scrollTrigger: { trigger: h, start: 'top 85%', once: true } }));
      ScrollTrigger.refresh();
    }));
  }, el);

  let counted = false;
  function numbers() {
    if (state.status !== 'ready') return;
    const s = stats(state.takes);
    const put = (k = 1) => el.querySelectorAll('[data-n]').forEach((d) => { d.textContent = fmt(Math.round(s[d.dataset.n] * k)); });
    if (counted || reduced()) return put();
    counted = true;
    const o = { k: 0 };
    put(0);
    ctx.add(() => gsap.to(o, { k: 1, duration: 1.6, ease: 'expo.out', onUpdate: () => put(o.k), scrollTrigger: { trigger: $('.numbers dl'), start: 'top 85%', once: true } }));
  }

  return {
    update() {
      const time = now();
      const live = state.takes.filter((t) => !t.hidden);
      const waiting = { undeployed: 'Opens at launch on BOT Chain.', loading: 'Loading from BOT Chain…', error: 'Couldn’t reach BOT Chain just now.' }[state.status];
      $('.topic-list').innerHTML = TOPICS.map((name, i) => {
        const top = feed(live, { topic: i }, time).sort((a, b) => votes(b) - votes(a))[0];
        return `<a href="${href(`/app?topic=${i}`)}" data-link><h3>${name}</h3><p>${top ? esc(top.take) : waiting ?? 'No takes yet. Start one.'}</p><span>${top ? plural(votes(top), 'vote') : ''}${icon.arrow}</span></a>`;
      }).join('');
      const best = leaderboard(state.takes, time).comebacks.slice(0, 3);
      $('.cb-list').innerHTML = best.length
        ? best.map((t) => `<a href="${href(`/t/${t.id}`)}" data-link><s>${esc(t.take)}</s><p>${esc(t.counter)}</p><footer><b>Won by ${plural(comeback(t), 'vote')}</b><span class="mono">${TOPICS[t.topic]} / ${short(t.author)}</span></footer></a>`).join('')
        : `<p class="cb-none">${waiting ?? 'No verdicts in yet this week. A comeback lands here once Toc wins the vote.'}</p>`;
      $('.numbers-note').textContent = waiting ?? '';
      numbers();
    },
    destroy() { dead = true; ctx.revert(); lens.destroy(); unspark(); },
  };
}
