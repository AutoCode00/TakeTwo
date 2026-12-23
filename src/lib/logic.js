// Pure rules: limits, visibility, ranking, badges. No DOM, no chain.
export const TOPICS = ['Food', 'Tech', 'Movies & shows', 'Life', 'Web3'];
export const MAX_TAKE = 140;
export const MAX_COUNTER = 400;
export const DAY = 86400;
export const WEEK = 7 * DAY;

export const byteLen = (s) => new TextEncoder().encode(s).length;
export const weekOf = (ts) => Math.floor(ts / WEEK);
export const votes = (t) => t.votesTake + t.votesTwo;
export const comeback = (t) => t.votesTwo - t.votesTake;

// Results stay hidden until you vote, or until the take is 24h old.
export const revealed = (t, now) => t.myVote > 0 || now - t.at >= DAY;

export function share(t) {
  const n = votes(t);
  if (!n) return { take: 50, two: 50 };
  const take = Math.round((t.votesTake / n) * 100);
  return { take, two: 100 - take };
}
export const winner = (t) => (comeback(t) > 0 ? 'two' : comeback(t) < 0 ? 'take' : null);

export function feed(takes, { sort = 'trending', topic = null } = {}, now) {
  const list = takes.filter((t) => topic === null || t.topic === topic);
  if (sort === 'new') return list.sort((a, b) => b.id - a.id);
  // votes, decayed by age, so fresh arguments can climb
  const heat = (t) => (votes(t) + 1) / Math.pow((now - t.at) / 3600 + 2, 1.2);
  return list.sort((a, b) => heat(b) - heat(a) || b.id - a.id);
}

const visible = (takes) => takes.filter((t) => !t.hidden);
export function leaderboard(takes, now) {
  const week = visible(takes).filter((t) => weekOf(t.at) === weekOf(now));
  const top = week.filter((t) => votes(t) > 0).sort((a, b) => votes(b) - votes(a) || a.id - b.id);
  const by = new Map();
  for (const t of week) {
    const p = by.get(t.author) ?? { author: t.author, takes: 0, votes: 0 };
    p.takes++;
    p.votes += votes(t);
    by.set(t.author, p);
  }
  return {
    top,
    // Only takes this viewer may already see, so the board never leaks a hidden result.
    comebacks: week.filter((t) => comeback(t) > 0 && revealed(t, now)).sort((a, b) => comeback(b) - comeback(a) || a.id - b.id),
    posters: [...by.values()].sort((a, b) => b.votes - a.votes || b.takes - a.takes),
  };
}

export function badges(t, takes, now) {
  const out = [];
  const first = takes.filter((x) => x.author === t.author).reduce((m, x) => Math.min(m, x.id), Infinity);
  if (t.id === first) out.push('first');
  if (votes(t) >= 100) out.push('hundred');
  const lb = leaderboard(takes, now);
  if (lb.top[0]?.id === t.id) out.push('weekly');
  if (lb.comebacks[0]?.id === t.id) out.push('comeback');
  return out;
}

export function stats(takes) {
  const v = visible(takes);
  return { takes: v.length, votes: v.reduce((n, t) => n + votes(t), 0), comebacks: v.filter((t) => comeback(t) > 0).length };
}
