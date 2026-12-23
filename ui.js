// Shared markup helpers. Everything read from the chain or the AI goes through esc().
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const base = import.meta.env.BASE_URL;
export const href = (path) => base + path.replace(/^\//, '');
export const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
export const fmt = (n) => n.toLocaleString('en-US');
export const plural = (n, w) => `${fmt(n)} ${w}${n === 1 ? '' : 's'}`;
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function ago(at, now) {
  const s = Math.max(0, now - at);
  return s < 60 ? 'just now' : s < 3600 ? `${Math.floor(s / 60)}m ago` : s < 86400 ? `${Math.floor(s / 3600)}h ago` : `${Math.floor(s / 86400)}d ago`;
}

export const logo = `<svg class="logo-mark" viewBox="4 3 24 26" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 11.5C9 4.500 23 4.500 23 11.500c0 2.600-2 3.900-4.500 4.700"/><path d="M23 20.500C23 27.500 9 27.500 9 20.500c0-2.600 2-3.900 4.500-4.700"/></g><g fill="currentColor"><circle cx="9.500" cy="11.500" r="2.800"/><circle cx="22.500" cy="20.500" r="2.800"/></g></svg>`;

export const MIC_PATHS = [
  'M20 22a12 12 0 0 1 24 0v18a12 12 0 0 1-24 0z',
  'M12 35v5a20 20 0 0 0 40 0v-5',
  'M32 60v22',
  'M19 82h26',
  'M20 38h24',
];
/** Tic (mint, argues for) looks right; Toc (rose, argues against) looks left. */
export function mic(who, cls = '') {
  const dx = who === 'tic' ? 2 : -2;
  return `<svg class="mic ${who} ${cls}" viewBox="6 4 52 84" role="img" aria-label="${who === 'tic' ? 'Tic' : 'Toc'}">
    <g class="mic-stand">${MIC_PATHS.slice(1, 4).map((d) => `<path d="${d}"/>`).join('')}</g>
    <g class="mic-head"><path d="${MIC_PATHS[0]}"/><path d="${MIC_PATHS[4]}"/>
    <g class="mic-eyes"><circle cx="${28 + dx}" cy="28" r="1.900"/><circle cx="${36 + dx}" cy="28" r="1.900"/></g></g></svg>`;
}

const I = (d) => `<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`;
export const icon = {
  arrow: I('M3 8h10M9 4l4 4-4 4'),
  out: I('M5 11l6-6M6 5h5v5'),
  copy: I('M6 6h7v7H6zM10 6V3H3v7h3'),
  close: I('M4 4l8 8M12 4l-8 8'),
  redo: I('M13 8a5 5 0 1 1-1.500-3.500M13 2.500v3h-3'),
  flag: I('M4 14V3h7l-1.500 2.500L11 8H4'),
  down: I('M8 3v8M4.500 8L8 11.500 11.500 8M3 14h10'),
  menu: I('M2.500 5.500h11M2.500 10.500h11'),
  check: I('M3.500 8.500l3 3 6-7'),
};

let timer;
export function toast(msg, { kind = 'info', link } = {}) {
  const el = document.getElementById('toast');
  el.innerHTML = `<p class="${kind}">${esc(msg)}${link ? ` <a href="${esc(link.href)}" target="_blank" rel="noopener">${esc(link.text)}</a>` : ''}</p>`;
  el.classList.add('on');
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('on'), kind === 'error' ? 7000 : 4500);
}
