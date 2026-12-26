import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { mailbox, resetMailboxState } from '../src/devices/mailbox.js';
import { normalizeConfig } from '../src/config.js';
import { fakeFetch, devicesBody, CONFIG_VALUES } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig(CONFIG_VALUES);

beforeEach(() => resetMailboxState());

test('refresh_mailbox returns the declared outputs and fires no scene event', async () => {
  const gladys = createFakeGladys();
  // A baseline, then a change: a poll would fire, an action must not.
  await mailbox.read(gladys, config, { fetchImpl: fakeFetch(devicesBody({ mail: false })) });
  const outputs = await SCENE_ACTIONS.refresh_mailbox(gladys, {
    config,
    fetchImpl: fakeFetch(devicesBody({ mail: true, battery: 55 })),
  });
  assert.deepEqual(outputs, { mail_present: true, door_open: false, battery: 55 });
  const declared = manifest.scene_actions[0].outputs.map((o) => o.key);
  for (const key of Object.keys(outputs)) {
    assert.ok(declared.includes(key), `output "${key}" is not declared`);
  }
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('refresh_mailbox fails when the integration is not configured', async () => {
  await assert.rejects(
    SCENE_ACTIONS.refresh_mailbox(createFakeGladys(), { config: normalizeConfig() }),
    /not configured/,
  );
});

test('mail_delivered data matches the declared fields and variables', async () => {
  const gladys = createFakeGladys();
  await mailbox.read(gladys, config, {
    fetchImpl: fakeFetch(devicesBody({ mail: false, battery: 80 })),
  });
  await mailbox.read(gladys, config, {
    fetchImpl: fakeFetch(devicesBody({ mail: true, battery: 80 })),
  });
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, 'mail_delivered');
  assert.equal(event.data.device, gladys.externalIds('mailbox', 'mb-1').device);
  const trigger = manifest.scene_triggers.find((t) => t.key === event.key);
  const allowed = [...trigger.fields, ...trigger.variables].map((f) => f.key);
  for (const key of Object.keys(event.data)) {
    assert.ok(allowed.includes(key), `data.${key} is not declared`);
  }
});
