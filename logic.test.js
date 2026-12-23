import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../src/lib/logic.js';

const now = L.WEEK * 2900 + 3 * L.DAY;
const t = (id, o = {}) => ({ id, author: 'a', topic: 0, votesTake: 0, votesTwo: 0, hidden: false, at: now - 60, myVote: 0, ...o });

test('results reveal after a vote or 24h', () => {
  assert.equal(L.revealed(t(0), now), false);
  assert.equal(L.revealed(t(0, { myVote: 2 }), now), true);
  assert.equal(L.revealed(t(0, { at: now - L.DAY }), now), true);
});
test('share always sums to 100', () => {
  assert.deepEqual(L.share(t(0)), { take: 50, two: 50 });
  assert.deepEqual(L.share(t(0, { votesTake: 1, votesTwo: 2 })), { take: 33, two: 67 });
});
test('leaderboard: this week only, no hidden takes, no leaked results', () => {
  const old = now - L.DAY;
  const lb = L.leaderboard([
    t(0, { votesTake: 9, at: now - L.WEEK }),
    t(1, { votesTwo: 5, at: old }),
    t(2, { votesTwo: 50, hidden: true, at: old }),
    t(3, { votesTwo: 7, author: 'b' }),
    t(4, { votesTake: 6, author: 'b', at: old }),
  ], now);
  assert.deepEqual(lb.top.map((x) => x.id), [3, 4, 1]);
  assert.deepEqual(lb.comebacks.map((x) => x.id), [1]);
  assert.deepEqual(lb.posters.map((p) => [p.author, p.votes]), [['b', 13], ['a', 5]]);
});
test('feed filters by topic and sorts', () => {
  const list = [t(0, { votesTake: 20 }), t(1, { topic: 1 }), t(2)];
  assert.deepEqual(L.feed(list, { sort: 'new' }, now).map((x) => x.id), [2, 1, 0]);
  assert.equal(L.feed(list, {}, now)[0].id, 0);
  assert.deepEqual(L.feed(list, { topic: 1 }, now).map((x) => x.id), [1]);
});
test('badges and stats', () => {
  const list = [t(0, { votesTwo: 100 }), t(1, { votesTake: 1 })];
  assert.deepEqual(L.badges(list[0], list, now), ['first', 'hundred', 'weekly']);
  assert.deepEqual(L.badges(list[1], list, now), []);
  assert.deepEqual(L.stats(list), { takes: 2, votes: 101, comebacks: 1 });
});
