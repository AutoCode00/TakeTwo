import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { argue, check, invalid } from '../worker/src/index.js';

const env = { ALLOWED_ORIGINS: 'https://ok.test', LIMITER: { limit: async () => ({ success: true }) } };
const req = (path, body, origin = 'https://ok.test') => new Request('https://w.test' + path, { method: 'POST', headers: { origin }, body: JSON.stringify(body) });
const take = { take: 'Cereal is soup.', topic: 0 };

test('rejects bad input, unknown origins and rate-limited callers', async () => {
  assert.equal(invalid(take), null);
  assert.equal((await worker.fetch(req('/take/check', { take: 'x'.repeat(141), topic: 0 }), env)).status, 400);
  assert.equal((await worker.fetch(req('/take/check', { take: 'x', topic: 9 }), env)).status, 400);
  assert.equal((await worker.fetch(req('/take/check', take, 'https://evil.test'), env)).status, 403);
  assert.equal((await worker.fetch(req('/nope', take), env)).status, 404);
  assert.equal((await worker.fetch(req('/take/check', take), { ...env, LIMITER: { limit: async () => ({ success: false }) } })).status, 429);
});
test('declines always carry a friendly reason', async () => {
  const r = await check(env, take, async () => ({ allowed: false, reason: '' }));
  assert.equal(r.allowed, false);
  assert.match(r.reason, /keep it fun/);
});
test('argue retries an oversized counter once, then fails', async () => {
  let n = 0;
  const long = { allowed: true, reason: '', take: 'a', takeTwo: 'é'.repeat(201) };
  const r = await argue(env, take, async () => (n++ ? { ...long, takeTwo: 'Fine.' } : long));
  assert.deepEqual([n, r.takeTwo], [2, 'Fine.']);
  await assert.rejects(argue(env, take, async () => long));
});
