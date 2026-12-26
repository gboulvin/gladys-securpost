import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { MAILBOX_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { fakeFetch, devicesBody, CONFIG_VALUES } from './helpers.js';

const gladys = createFakeGladys();
const config = normalizeConfig(CONFIG_VALUES);
const widget = WIDGETS[MAILBOX_STATUS_WIDGET];
const get = (cfg) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config: cfg });

test('the content is valid, configured or not', async () => {
  assert.deepEqual(validateWidgetContent(await get(config)), []);
  assert.deepEqual(validateWidgetContent(await get(normalizeConfig())), []);
});

test('the live tiles reference features the integration publishes', async () => {
  const ids = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await get(config)).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) {
    assert.ok(ids.has(tile.device_feature));
  }
});

test('the refresh button reads the mailbox and answers a short toast', async () => {
  const fresh = createFakeGladys();
  const button = (await get(config)).components.find((c) => c.type === 'button');
  const message = await widget.action(fresh, {
    actionKey: button.action.key,
    params: {},
    settings: {},
    config,
    fetchImpl: fakeFetch(devicesBody({ mail: true })),
  });
  assert.ok(message.en && message.en.length <= 200);
  assert.ok(fresh.fake.states.length > 0);
});

test('an unknown widget action fails', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'x', params: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
