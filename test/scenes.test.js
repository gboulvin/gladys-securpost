import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startApp, addDevices, fakeCloud, apiMailbox } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);

test('refresh_mailbox returns the declared outputs and fires no scene event', async () => {
  const cloud = fakeCloud({ count: 0 });
  const gladys = await startApp(cloud);
  const [device] = await addDevices(gladys);
  // A baseline, then a change: a poll would fire, an action must not.
  await gladys.fake.poll(device);
  cloud.mailboxes = [apiMailbox({ count: 1, battery: 55 })];
  const ack = await gladys.fake.sceneAction('refresh_mailbox', {});
  assert.equal(ack.success, true);
  const outputs = ack.data.outputs ?? ack.data;
  assert.deepEqual(outputs, {
    mail_present: true,
    door_open: false,
    mail_count: 1,
    battery: 55,
    content: 'letter',
  });
  const declared = manifest.scene_actions[0].outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(outputs).sort(), declared.sort());
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('refresh_mailbox leaves an unknown battery out instead of answering 0 %', async () => {
  const gladys = await startApp(fakeCloud({ battery: null }));
  const ack = await gladys.fake.sceneAction('refresh_mailbox', {});
  assert.ok(!('battery' in (ack.data.outputs ?? ack.data)));
});

test('refresh_mailbox reads the chosen mailbox', async () => {
  const gladys = await startApp(fakeCloud({}, { id: 'mb-2', count: 4 }));
  const { device } = gladys.externalIds('mailbox', 'mb-2');
  const ack = await gladys.fake.sceneAction('refresh_mailbox', { device });
  assert.equal((ack.data.outputs ?? ack.data).mail_count, 4);
});

test('refresh_mailbox fails when the integration is not configured', async () => {
  const gladys = await startApp(fakeCloud({}), { config: {} });
  const ack = await gladys.fake.sceneAction('refresh_mailbox', {});
  assert.equal(ack.success, false);
  assert.match(ack.error, /not configured/);
});

test('mail_delivered data matches the declared fields and variables', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const cloud = fakeCloud({ count: 0 });
  const gladys = await startApp(cloud);
  const [device] = await addDevices(gladys);
  await gladys.fake.poll(device);
  t.mock.timers.tick(300_000);
  cloud.mailboxes = [apiMailbox({ count: 1, content: 'PARCEL', battery: 80 })];
  await gladys.fake.poll(device);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, 'mail_delivered');
  assert.deepEqual(event.data, {
    device: device.external_id,
    mail_count: 1,
    battery: 80,
    content: 'parcel',
  });
  const trigger = manifest.scene_triggers.find((s) => s.key === event.key);
  const declared = new Set([...trigger.fields, ...trigger.variables].map((f) => f.key));
  assert.deepEqual(Object.keys(event.data).sort(), [...declared].sort());
});
