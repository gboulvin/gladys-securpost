import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startApp, addDevices, fakeCloud } from './helpers.js';

test('without a token: nothing is discovered, the status says what to do', async () => {
  const cloud = fakeCloud({});
  const gladys = await startApp(cloud, { config: {} });
  assert.deepEqual(gladys.fake.discoveredDevices, []);
  assert.equal(gladys.fake.connectionStatus.connected, false);
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.ok(gladys.fake.connectionStatus.message[lang]);
  }
  assert.equal(cloud.apiCalls.length, 0);
});

test('saving a token updates the status and discovers every mailbox', async () => {
  const gladys = await startApp(fakeCloud({}, { id: 'mb-2', name: 'Office' }), { config: {} });
  await gladys.fake.configUpdated({ api_token: 'tok' });
  assert.equal(gladys.fake.connectionStatus.connected, true);
  assert.deepEqual(
    gladys.fake.discoveredDevices.map((d) => d.name),
    ['Home', 'Office'],
  );
});

test('a refused token is never reported as connected', async () => {
  const cloud = fakeCloud({});
  cloud.status = 401;
  const gladys = await startApp(cloud);
  assert.equal(gladys.fake.connectionStatus.connected, false);
  assert.match(gladys.fake.connectionStatus.message.fr, /refusé/);
});

test('a failing poll turns the status off, the next good one turns it on', async () => {
  const cloud = fakeCloud({});
  const gladys = await startApp(cloud);
  const [device] = await addDevices(gladys);
  cloud.networkError = true;
  assert.equal((await gladys.fake.poll(device)).success, false);
  assert.equal(gladys.fake.connectionStatus.connected, false);
  cloud.networkError = false;
  assert.equal((await gladys.fake.poll(device)).success, true);
  assert.equal(gladys.fake.connectionStatus.connected, true);
  // Off, then on: the status is sent when it changes only.
  assert.equal(gladys.fake.connectionStatuses.length, 3);
});

test('an outage keeps the devices already discovered', async () => {
  const cloud = fakeCloud({});
  const gladys = await startApp(cloud);
  cloud.status = 500;
  await gladys.fake.scanRequest().catch(() => {});
  assert.equal(gladys.fake.discoveredDevices.length, 1);
});

test('each device is polled for its own mailbox, at the interval of the user', async () => {
  const cloud = fakeCloud({ count: 0 }, { id: 'mb-2', count: 3 });
  const gladys = await startApp(cloud);
  const [home, office] = await addDevices(gladys);
  await gladys.fake.poll(home);
  await gladys.fake.poll(office);
  assert.equal(gladys.fake.lastState(`${home.external_id}:count`), 0);
  assert.equal(gladys.fake.lastState(`${office.external_id}:count`), 3);
  const calls = cloud.apiCalls.length;
  await gladys.fake.poll(home);
  assert.equal(cloud.apiCalls.length, calls, 'not due yet');
});

test('a mailbox that lost its connection shows as unreachable', async () => {
  const cloud = fakeCloud({});
  const gladys = await startApp(cloud);
  const [device] = await addDevices(gladys);
  cloud.mailboxes[0].disconnected = true;
  await gladys.fake.poll(device);
  assert.equal(gladys.fake.transports.at(-1).transport, 'unreachable');
});

test('test_connection answers in four languages, or explains the failure', async () => {
  const cloud = fakeCloud({});
  const gladys = await startApp(cloud);
  const ok = await gladys.fake.action('test_connection', {});
  assert.equal(ok.success, true);
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.ok(ok.data.message[lang]);
  }
  cloud.status = 401;
  const refused = await gladys.fake.action('test_connection', {});
  assert.equal(refused.success, false);
  assert.match(refused.error, /refused the access token/);
  assert.equal(gladys.fake.connectionStatus.connected, false);
});

test('an error about one request does not change the connection status', async () => {
  const gladys = await startApp(fakeCloud({}, { id: 'mb-2' }));
  const ack = await gladys.fake.sceneAction('refresh_mailbox', {});
  assert.equal(ack.success, false);
  assert.match(ack.error, /choose the mailbox/);
  await gladys.fake.widgetAction('mailbox_status', 'nope', {}, { settings: {} });
  assert.equal(gladys.fake.connectionStatus.connected, true);
});
