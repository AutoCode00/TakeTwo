import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './style.css';
import { footer, header, wireFooter, wireHeader } from './chrome.js';
import { stats } from './lib/logic.js';
import { init, state, subscribe } from './store.js';
import { base, fmt } from './ui.js';
import * as home from './views/home.js';
import * as app from './views/app.js';
import * as take from './views/take.js';
import * as legal from './views/legal.js';

const root = document.getElementById('root');
let view = null;
let shown = '';

function route() {
  const path = '/' + location.pathname.slice(base.length - 1).replace(/^\/+|\/+$/g, '');
  const t = path.match(/^\/t\/(\d+)$/);
  if (path === '/') return [home, {}];
  if (path === '/app') return [app, {}];
  if (t) return [take, { id: Number(t[1]) }];
  if (path === '/privacy' || path === '/terms') return [legal, { page: path.slice(1) }];
  return [legal, { page: 'missing' }];
}

function render(first) {
  const [mod, params] = route();
  const key = location.pathname;
  if (key !== shown) {
    view?.destroy?.();
    shown = key;
    root.innerHTML = `${header(mod === home)}<main id="main" class="${mod.name}">${mod.html(params)}</main>${footer()}`;
    document.title = mod.title(params);
    const head = wireHeader(root);
    wireFooter(root);
    const v = mod.mount(root.querySelector('main'), params) ?? {};
    const update = () => {
      head.draw();
      const s = stats(state.takes);
      root.querySelector('.foot-stats').hidden = state.status !== 'ready';
      root.querySelectorAll('.foot-stats [data-s]').forEach((el) => { el.textContent = fmt(s[el.dataset.s]); });
      v.update?.();
    };
    const off = subscribe(update);
    view = { ...v, destroy() { off(); head.off(); v.destroy?.(); } };
    update();
    if (!location.hash) scrollTo(0, 0);
  }
  view.navigate?.(new URLSearchParams(location.search));
  if (location.hash) requestAnimationFrame(() => document.querySelector(location.hash)?.scrollIntoView({ behavior: first === true ? 'auto' : 'smooth' }));
}

export function go(url) {
  history.pushState(null, '', url);
  render();
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-link]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault();
  go(a.href);
});
addEventListener('popstate', render);
render(true);
init();
