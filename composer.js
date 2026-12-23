import { MAX_TAKE, TOPICS, byteLen } from './lib/logic.js';
import { argue, checkTake } from './lib/ai.js';
import * as chain from './lib/chain.js';
import { NETWORK } from './lib/config.js';
import { ensureWallet, refresh } from './store.js';
import { esc, icon, mic, toast } from './ui.js';

const IDEAS = ['Pineapple belongs on pizza.', 'Dark mode is overrated.', 'The sequel was better.', 'Mornings are a scam.', 'Gas fees build character.'];

/** Write -> check -> argue -> post, all in one panel. */
export function mountComposer(root, { onPosted }) {
  const s = { step: 'write', take: '', topic: 0, mine: '', two: '', checked: '', fresh: true, error: '', busy: '', hash: '' };
  const left = (v) => MAX_TAKE - byteLen(v.trim());
  const set = (o) => { Object.assign(s, o); draw(); };

  function counter(input) {
    const n = left(input.value);
    const out = root.querySelector('.count');
    out.textContent = n < 0 ? `${-n} over` : n;
    out.classList.toggle('over', n < 0);
    root.querySelector('[data-go]').disabled = n < 0 || !input.value.trim();
  }

  function draw() {
    const busy = Boolean(s.busy);
    root.classList.toggle('busy', busy);
    const err = s.error ? `<p class="err" role="alert">${esc(s.error)}</p>` : '';
    if (s.step === 'write') {
      root.innerHTML = `<h2>What’s your take?</h2>
        <form><label class="vh" for="take">Your take</label>
        <div class="field"><textarea id="take" rows="4" placeholder="${esc(IDEAS[s.topic])}" ${busy ? 'disabled' : ''}>${esc(s.take)}</textarea><span class="count"></span></div>
        <fieldset ${busy ? 'disabled' : ''}><legend>Topic</legend><div class="chips">${TOPICS.map((t, i) => `<label><input type="radio" name="topic" value="${i}" ${i === s.topic ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>
        ${err}
        <button class="btn primary" data-go>${busy ? esc(s.busy) : 'Get the comeback'}</button></form>`;
    } else {
      root.innerHTML = `<h2>Both sides</h2>
        <form>
        <div class="draft tic-side"><label for="mine">${mic('tic')}Take <small>you can edit this</small></label>
        <div class="field"><textarea id="mine" rows="4" ${busy ? 'disabled' : ''}>${esc(s.mine)}</textarea><span class="count"></span></div>
        ${s.mine !== s.take ? '<button type="button" class="text" data-original>Use my original words</button>' : ''}</div>
        <div class="draft toc-side"><span class="lbl">${mic('toc')}Take Two</span><p>${esc(s.two)}</p>
        ${s.fresh ? `<button type="button" class="text" data-again ${busy ? 'disabled' : ''}>${icon.redo}New counter</button>` : ''}</div>
        ${err}
        <button class="btn primary" data-go>${busy ? esc(s.busy) : 'Post take'}</button>
        ${s.hash ? `<a class="text" href="${NETWORK.explorer}/tx/${s.hash}" target="_blank" rel="noopener">View transaction ${icon.out}</a>` : `<button type="button" class="text" data-back ${busy ? 'disabled' : ''}>Start over</button>`}
        </form>`;
    }
    const input = root.querySelector('textarea');
    counter(input);
    if (busy) root.querySelector('[data-go]').disabled = true;
    input.oninput = () => { s[s.step === 'write' ? 'take' : 'mine'] = input.value; counter(input); };
  }

  async function getSides() {
    const take = s.take.trim();
    set({ busy: 'Checking it’s a fun one…', error: '' });
    try {
      const c = await checkTake(take, s.topic);
      if (!c.allowed) return set({ busy: '', error: c.reason });
      set({ busy: 'Toc is warming up…' });
      const r = await argue(take, s.topic);
      if (!r.allowed) return set({ busy: '', error: r.reason });
      set({ step: 'review', busy: '', take, mine: r.take, two: r.takeTwo, checked: r.take, fresh: true, hash: '' });
    } catch (e) { set({ busy: '', error: e.message }); }
  }

  async function again() {
    set({ busy: 'Toc is trying another angle…', error: '' });
    try {
      const r = await argue(s.mine.trim(), s.topic, s.two);
      if (!r.allowed) return set({ busy: '', error: r.reason });
      set({ busy: '', two: r.takeTwo, fresh: false });
    } catch (e) { set({ busy: '', error: e.message }); }
  }

  async function post() {
    const mine = s.mine.trim();
    set({ error: '', busy: 'Getting ready…' });
    try {
      // The original take already passed; anything else you typed has to pass too.
      if (mine !== s.checked && mine !== s.take) {
        const c = await checkTake(mine, s.topic);
        if (!c.allowed) return set({ busy: '', error: c.reason });
        s.checked = mine;
      }
    } catch (e) { return set({ busy: '', error: e.message }); }
    if (!(await ensureWallet())) return set({ busy: '' });
    set({ busy: 'Confirm in your wallet…' });
    try {
      const id = await chain.postTake(s.topic, mine, s.two, (hash) => set({ busy: 'Posting to BOT Chain…', hash }));
      Object.assign(s, { step: 'write', take: '', mine: '', two: '', busy: '', hash: '', checked: '' });
      draw();
      toast('Posted. Let the voting begin.');
      await refresh();
      onPosted(id);
    } catch (e) {
      console.error(e);
      set({ busy: '', hash: '', error: chain.explain(e) });
    }
  }

  root.addEventListener('change', (e) => {
    if (e.target.name !== 'topic') return;
    s.topic = Number(e.target.value);
    root.querySelector('textarea').placeholder = IDEAS[s.topic];
  });
  root.addEventListener('submit', (e) => { e.preventDefault(); if (!s.busy) s.step === 'write' ? getSides() : post(); });
  root.addEventListener('click', (e) => {
    if (s.busy) return;
    if (e.target.closest('[data-again]')) again();
    if (e.target.closest('[data-back]')) set({ step: 'write', error: '' });
    if (e.target.closest('[data-original]')) set({ mine: s.take, error: '' });
  });
  draw();
  return { setTopic(i) { if (s.step === 'write' && !s.busy) set({ topic: i }); } };
}
