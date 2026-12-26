import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import { mailbox, resetMailboxState } from '../src/devices/mailbox.js';
import { normalizeConfig } from '../src/config.js';
import { fakeFetch, devicesBody, CONFIG_VALUES } from './helpers.js';

const config = normalizeConfig(CONFIG_VALUES);
const state = (mail) => devicesBody({ mail });

beforeEach(() => resetMailboxState());

test('nothing is discovered until the mailbox is configured', () => {
  assert.deepEqual(buildDiscoveredDevices(createFakeGladys(), normalizeConfig()), []);
});

test('Gladys accepts the discovery payload, with every required column', async () => {
  const gladys = createFakeGladys();
  const devices = buildDiscoveredDevices(gladys, config);
  assert.equal(devices.length, DEVICE_BLUEPRINTS.length);
  await gladys.publishDiscoveredDevices(devices);
  for (const feature of devices.flatMap((d) => d.features)) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[key], undefined, `${feature.external_id}: ${key}`);
    }
    assert.ok(feature.min <= feature.max);
  }
});

test('the external id is built from the mailbox id', () => {
  const gladys = createFakeGladys();
  const [device] = buildDiscoveredDevices(gladys, config);
  assert.equal(device.external_id, gladys.externalIds('mailbox', 'mb-1').device);
  assert.equal(findBlueprintByDevice(gladys, device, config), mailbox);
});

test('a poll publishes the states and fires no event the first time', async () => {
  const gladys = createFakeGladys();
  await mailbox.read(gladys, config, { fetchImpl: fakeFetch(state(true)) });
  assert.equal(gladys.fake.states.length, 3);
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('events fire on the transitions only', async () => {
  const gladys = createFakeGladys();
  const read = (mail) => mailbox.read(gladys, config, { fetchImpl: fakeFetch(state(mail)) });
  await read(false);
  await read(false);
  await read(true);
  await read(true);
  await read(false);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    ['mail_delivered', 'mailbox_emptied'],
  );
});

test('a refresh without events leaves the next poll to detect the change', async () => {
  const gladys = createFakeGladys();
  await mailbox.read(gladys, config, { fetchImpl: fakeFetch(state(false)) });
  await mailbox.read(gladys, config, { emitEvents: false, fetchImpl: fakeFetch(state(true)) });
  assert.equal(gladys.fake.sceneEvents.length, 0);
  await mailbox.read(gladys, config, { fetchImpl: fakeFetch(state(true)) });
  assert.equal(gladys.fake.sceneEvents.length, 1);
});

test('test_connection answers in four languages', async () => {
  const message = await mailbox.actions.test_connection(createFakeGladys(), {
    config,
    fetchImpl: fakeFetch(state(true)),
  });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.ok(message[lang]);
  }
});

test('the poller skips a poll that is not due', async () => {
  const gladys = createFakeGladys();
  const [device] = buildDiscoveredDevices(gladys, config);
  const poll = createPoller();
  const original = mailbox.onPoll;
  let reads = 0;
  mailbox.onPoll = async () => {
    reads += 1;
  };
  try {
    assert.equal(await poll(gladys, device, config), true);
    assert.equal(await poll(gladys, device, config), false);
    assert.equal(reads, 1);
  } finally {
    mailbox.onPoll = original;
  }
});

test('battery_low and mailbox_disconnected fire once, on the transition', async () => {
  const gladys = createFakeGladys();
  const read = (patch) => {
    const body = devicesBody({});
    Object.assign(body[0], patch);
    return mailbox.read(gladys, config, { fetchImpl: fakeFetch(body) });
  };
  await read({});
  await read({ battery: { level: 8, low: true } });
  await read({ battery: { level: 7, low: true } });
  await read({ disconnected: true });
  await read({ disconnected: true });
  await read({ disconnected: false });
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    ['battery_low', 'mailbox_disconnected'],
  );
});
