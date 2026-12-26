import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createClient } from '../src/securpost.js';
import { createSession } from '../src/session.js';
import { fakeCloud } from './helpers.js';

function clientOf(cloud) {
  const gladys = createFakeGladys();
  gladys.config = { api_token: 'tok' };
  return createClient(gladys, createSession(gladys, cloud), cloud);
}

test('the list is parsed and the token sent as a Bearer', async () => {
  const cloud = fakeCloud({ count: 2, content: 'PARCEL', door: true, battery: 87.4 });
  assert.deepEqual(await clientOf(cloud).listMailboxes(), [
    {
      id: 'mb-1',
      name: 'Home',
      mailCount: 2,
      content: 'parcel',
      doorOpen: true,
      battery: 87,
      batteryLow: false,
      disconnected: false,
    },
  ]);
  assert.deepEqual(cloud.apiCalls, [
    { url: 'https://api.securpost.app/integrations/v1/devices', token: 'tok' },
  ]);
});

test('missing and out-of-range values are handled', async () => {
  const cloud = fakeCloud({ battery: null, name: null }, { id: 'mb-2', battery: 250 });
  cloud.mailboxes[0].lastEvent = null;
  const [first, second] = await clientOf(cloud).listMailboxes();
  assert.equal(first.battery, null);
  assert.equal(first.name, '');
  assert.equal(first.content, null);
  assert.equal(first.doorOpen, false);
  assert.equal(second.battery, 100);
});

test('errors have a code and never contain the token', async () => {
  const cloud = fakeCloud({});
  const failure = async (code) =>
    assert.rejects(
      clientOf(cloud).listMailboxes(),
      (e) => e.code === code && !/\btok\b/.test(e.message),
    );
  cloud.status = 401;
  await failure('auth');
  cloud.status = 500;
  await failure('unavailable');
  cloud.status = 200;
  cloud.mailboxes = { error: 'x' };
  await failure('unavailable');
  cloud.networkError = true;
  await failure('unavailable');
});
