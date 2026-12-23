import { card, wireCards } from '../card.js';
import { state } from '../store.js';
import { href } from '../ui.js';

export const name = 'take-page';
export const title = ({ id }) => `Take #${id} · Take Two`;
export const html = () => `<a class="back" href="${href('/app')}" data-link>Back to the feed</a><h1 class="vh">Take</h1><div class="slot"></div>`;
export function mount(el, { id }) {
  const slot = el.querySelector('.slot');
  const update = () => {
    const t = state.takes.find((x) => x.id === id);
    const msg = {
      loading: 'Loading from BOT Chain…',
      undeployed: 'Take Two isn’t live on BOT Chain yet.',
      error: 'Couldn’t reach BOT Chain. We’ll keep trying.',
      ready: 'There’s no take with this number.',
    }[state.status];
    slot.innerHTML = t ? card(t, { full: true }) : `<p class="empty">${msg}</p>`;
  };
  wireCards(slot, update);
  return { update };
}
