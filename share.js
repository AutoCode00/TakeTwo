import { toPng } from 'html-to-image';
import { sides } from './card.js';
import { TOPICS, votes } from './lib/logic.js';
import { esc, logo, plural } from './ui.js';

export async function downloadCard(t, show) {
  const el = document.createElement('div');
  el.className = 'share-card';
  el.innerHTML = `<header><span class="brand">${logo}Take Two</span><span>${esc(TOPICS[t.topic])}</span></header>
    ${sides(t, { show, buttons: false })}
    <footer><span>${show ? plural(votes(t), 'vote') + ' on BOT Chain' : 'Who argued better?'}</span><span>${esc(location.host)}</span></footer>`;
  const wrap = document.createElement('div');
  wrap.className = 'offscreen';
  wrap.append(el);
  document.body.append(wrap);
  try {
    await document.fonts.ready;
    const url = await toPng(el, { width: 1200, height: 630, pixelRatio: 2 });
    Object.assign(document.createElement('a'), { href: url, download: `take-two-${t.id}.png` }).click();
  } finally {
    wrap.remove();
  }
}
