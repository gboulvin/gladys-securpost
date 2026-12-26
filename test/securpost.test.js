import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchMailbox } from '../src/securpost.js';
import { normalizeConfig } from '../src/config.js';
import { fakeFetch, devicesBody, CONFIG_VALUES } from './helpers.js';

const config = normalizeConfig(CONFIG_VALUES);

test('fetchMailbox parses the device list and sends the token as a Bearer', async () => {
  const f = fakeFetch(devicesBody({ mail: true, door: true, battery: 87.4 }));
  const state = await fetchMailbox(config, f);
  assert.deepEqual(state, {
    mailPresent: true,
    doorOpen: true,
    battery: 87,
    disconnected: false,
    batteryLow: false,
    lastEventAt: '2026-01-01T10:00:00Z',
  });
  assert.match(f.calls[0].url, /\/integrations\/v1\/devices$/);
  assert.equal(f.calls[0].options.headers.Authorization, 'Bearer tok');
});

test('a missing battery is null and out-of-range values are clamped', async () => {
  const noBattery = devicesBody();
  noBattery[0].battery = { level: null, low: false };
  assert.equal((await fetchMailbox(config, fakeFetch(noBattery))).battery, null);
  assert.equal((await fetchMailbox(config, fakeFetch(devicesBody({ battery: 250 })))).battery, 100);
});

test('a device without event reads as door closed', async () => {
  const body = devicesBody();
  body[0].lastEvent = null;
  const state = await fetchMailbox(config, fakeFetch(body));
  assert.equal(state.doorOpen, false);
  assert.equal(state.lastEventAt, null);
});

test('errors are explicit and never contain the token', async () => {
  await assert.rejects(fetchMailbox(config, fakeFetch([], 401)), /refused the API token/);
  await assert.rejects(fetchMailbox(config, fakeFetch([])), /not found/);
  await assert.rejects(
    fetchMailbox(config, fakeFetch([], 500)),
    (e) => /500/.test(e.message) && !e.message.includes('tok'),
  );
});
