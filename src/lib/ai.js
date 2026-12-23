import { WORKER_URL } from './config.js';

async function call(path, body) {
  if (!WORKER_URL) throw new Error('The AI service isn’t connected yet.');
  let res;
  try {
    res = await fetch(WORKER_URL + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(60000) });
  } catch {
    throw new Error('Toc lost the mic for a second. Try again.');
  }
  if (res.status === 429) throw new Error('That’s a lot of takes at once. Wait a minute and try again.');
  if (!res.ok) throw new Error('Toc lost the mic for a second. Try again.');
  return res.json();
}
/** @returns {Promise<{allowed: boolean, reason: string}>} */
export const checkTake = (take, topic) => call('/take/check', { take, topic });
/** @returns {Promise<{allowed: boolean, reason: string, take: string, takeTwo: string}>} */
export const argue = (take, topic, previous) => call('/take/argue', { take, topic, previous });
