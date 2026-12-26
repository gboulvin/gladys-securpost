import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startApp, addDevices, fakeCloud, apiMailbox } from './helpers.js';

const CONFIG = { api_token: 'tok', poll_frequency: 60 };

/** Polls the device after each change of the mailbox; returns the events fired. */
async function play(t, steps, options = {}) {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const cloud = fakeCloud(steps[0]);
  const gladys = await startApp(cloud, { config: CONFIG, ...options });
  const [device] = await addDevices(gladys);
  for (const step of steps) {
    cloud.mailboxes = [apiMailbox(step)];
    assert.equal((await gladys.fake.poll(device)).success, true);
    t.mock.timers.tick(60_000);
  }
  return { gladys, device, cloud, keys: gladys.fake.sceneEvents.map((e) => e.key) };
}

test('the discovered device has every required column and the name of the mailbox', async () => {
  const gladys = await startApp(fakeCloud({}));
  const [device] = gladys.fake.discoveredDevices;
  assert.equal(device.external_id, gladys.externalIds('mailbox', 'mb-1').device);
  assert.equal(device.name, 'Home');
  for (const feature of device.features) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[key], undefined, `${feature.external_id}: ${key}`);
    }
  }
});

test('mailbox_id restricts the discovery to one mailbox', async () => {
  const gladys = await startApp(fakeCloud({}, { id: 'mb-2' }), {
    config: { ...CONFIG, mailbox_id: 'mb-2' },
  });
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  assert.match(gladys.fake.discoveredDevices[0].external_id, /mb-2$/);
});

test('a poll publishes every feature, and no event the first time', async (t) => {
  const { gladys, device, keys } = await play(t, [{ count: 2, content: 'PARCEL', low: true }]);
  const last = (key) => gladys.fake.lastState(`${device.external_id}:${key}`);
  assert.equal(last('mail'), 1);
  assert.equal(last('count'), 2);
  assert.equal(last('content'), 'parcel');
  assert.equal(last('door'), 0);
  assert.equal(last('battery'), 90);
  assert.equal(last('battery_low'), 1);
  assert.deepEqual(keys, []);
});

test('every delivery fires, even in a box that was not emptied', async (t) => {
  const { keys } = await play(t, [
    { count: 0 },
    { count: 1 },
    { count: 1 },
    { count: 2 },
    { count: 0 },
    { count: 0 },
  ]);
  assert.deepEqual(keys, ['mail_delivered', 'mail_delivered', 'mailbox_emptied']);
});

test('taking a part of the mail is neither a delivery nor an emptied box', async (t) => {
  const { keys } = await play(t, [{ count: 3 }, { count: 1 }]);
  assert.deepEqual(keys, []);
});

test('battery_low and mailbox_disconnected fire once, on the bad transition', async (t) => {
  const { keys } = await play(t, [
    {},
    { low: true },
    { low: true },
    { disconnected: true },
    { disconnected: true },
    {},
  ]);
  assert.deepEqual(keys, ['battery_low', 'mailbox_disconnected']);
});

test('a delivery made while the integration restarts is noticed', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'securpost-'));
  t.after(() => rm(dir, { recursive: true }));
  const statePath = join(dir, 'mailboxes.json');
  await play(t, [{ count: 0 }], { statePath });
  assert.equal(JSON.parse(await readFile(statePath, 'utf8'))['mb-1'].mailCount, 0);
  t.mock.timers.reset();
  const { keys } = await play(t, [{ count: 1 }], { statePath });
  assert.deepEqual(keys, ['mail_delivered']);
});

test('a damaged state file or an unwritable folder does not stop the polls', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'securpost-'));
  t.after(() => rm(dir, { recursive: true }));
  const statePath = join(dir, 'mailboxes.json');
  await writeFile(statePath, '{oops');
  assert.deepEqual((await play(t, [{ count: 0 }, { count: 1 }], { statePath })).keys, [
    'mail_delivered',
  ]);
  t.mock.timers.reset();
  const missing = join(dir, 'missing', 'mailboxes.json');
  assert.deepEqual((await play(t, [{ count: 0 }, { count: 1 }], { statePath: missing })).keys, [
    'mail_delivered',
  ]);
});
