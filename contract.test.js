import { test, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BrowserProvider, ContractFactory } from 'ethers';
import hre from 'hardhat';

const { abi, bytecode } = JSON.parse(readFileSync(new URL('../contracts/build/TakeTwo.json', import.meta.url)));
let owner, ann, bob, c;
const reverts = (p, name) => assert.rejects(p, (e) => {
  const data = e.data?.data ?? e.data ?? e.error?.data?.data ?? e.error?.data ?? e.info?.error?.data?.data ?? e.info?.error?.data;
  const got = e.revert?.name ?? (typeof data === 'string' ? c.interface.parseError(data)?.name : undefined);
  assert.equal(got, name, e.message);
  return true;
});
const post = async (who = ann, topic = 0, take = 'Pineapple belongs on pizza.', counter = 'It is a fruit salad in denial.') =>
  (await c.connect(who).post(topic, take, counter)).wait();

before(async () => {
  const provider = new BrowserProvider(hre.network.provider);
  [owner, ann, bob] = await Promise.all([0, 1, 2].map((i) => provider.getSigner(i)));
});
beforeEach(async () => {
  c = await new ContractFactory(abi, bytecode, owner).deploy();
  await c.waitForDeployment();
});

test('post stores the take and emits Posted', async () => {
  const r = await post();
  assert.equal(c.interface.parseLog(r.logs[0]).name, 'Posted');
  const t = await c.getTake(0);
  assert.equal(t.author, ann.address);
  assert.equal(t.take, 'Pineapple belongs on pizza.');
  assert.ok(t[8] > 0n);
  assert.deepEqual([...(await c.takesOf(ann.address))], [0n]);
  assert.equal(await c.total(), 1n);
});
test('limits are measured in bytes', async () => {
  await post(ann, 4, 'a'.repeat(140), 'b'.repeat(400));
  await reverts(post(ann, 0, 'a'.repeat(141)), 'BadLength');
  await reverts(post(ann, 0, 'é'.repeat(71)), 'BadLength');
  await reverts(post(ann, 0, 'ok', 'b'.repeat(401)), 'BadLength');
  await reverts(post(ann, 0, ''), 'BadLength');
  await reverts(post(ann, 0, 'ok', ''), 'BadLength');
  await reverts(post(ann, 5), 'BadTopic');
});
test('one final vote per wallet, never the author', async () => {
  await post();
  await reverts(c.connect(ann).vote(0, true), 'OwnTake');
  await (await c.connect(bob).vote(0, true)).wait();
  await (await c.connect(owner).vote(0, false)).wait();
  await reverts(c.connect(bob).vote(0, false), 'AlreadyVoted');
  await reverts(c.connect(bob).vote(9, false), 'NoSuchTake');
  const t = await c.getTake(0);
  assert.deepEqual([t.votesTake, t.votesTwo], [1n, 1n]);
  assert.deepEqual([...(await c.votesOf(bob.address, 0, 50))], [2n]);
});
test('reports count once per wallet; only the curator hides; hidden takes take no votes', async () => {
  await post();
  await (await c.connect(bob).report(0)).wait();
  await reverts(c.connect(bob).report(0), 'AlreadyReported');
  assert.equal((await c.getTake(0)).reports, 1n);
  await reverts(c.connect(bob).hide(0), 'NotCurator');
  await (await c.connect(owner).hide(0)).wait();
  await reverts(c.connect(bob).vote(0, true), 'TakeHidden');
});
test('getTakes pages safely', async () => {
  for (let i = 0; i < 3; i++) await post(ann, i, `take ${i}`);
  assert.deepEqual((await c.getTakes(1, 50)).map((t) => t.take), ['take 1', 'take 2']);
  assert.deepEqual((await c.getTakes(0, 2)).map((t) => t.take), ['take 0', 'take 1']);
  assert.equal((await c.getTakes(3, 5)).length, 0);
  assert.equal((await c.getTakes(1, 2n ** 256n - 1n)).length, 2);
});
