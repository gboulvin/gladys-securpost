import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { startApp, addDevices, fakeCloud } from './helpers.js';

const KEY = 'mailbox_status';

async function contentOf(gladys, settings = {}) {
  const ack = await gladys.fake.widgetGet(KEY, { settings });
  assert.equal(ack.success, true);
  const content = ack.data.content ?? ack.data;
  assert.deepEqual(validateWidgetContent(content), []);
  return content;
}

test('without a token or a device, the widget says what to do', async () => {
  const unconfigured = await startApp(fakeCloud({}), { config: {} });
  assert.match((await contentOf(unconfigured)).components[0].text.en, /access token/);
  const noDevice = await startApp(fakeCloud({}));
  assert.match((await contentOf(noDevice)).components[0].text.en, /Discovery/);
});

test('the live tiles show the features of the chosen mailbox', async () => {
  const gladys = await startApp(fakeCloud({}, { id: 'mb-2' }));
  const [home, office] = await addDevices(gladys);
  const tiles = async (settings) =>
    (await contentOf(gladys, settings)).components.flatMap((c) => c.device_feature ?? []);
  const known = office.features.map((f) => f.external_id);
  const chosen = await tiles({ device: office.external_id });
  assert.equal(chosen.length, 2);
  assert.ok(chosen.every((id) => known.includes(id)));
  assert.ok((await tiles({})).every((id) => id.startsWith(home.external_id)));
});

test('the refresh button reads the mailbox, and the content follows', async () => {
  const gladys = await startApp(fakeCloud({ count: 1, content: 'PARCEL', disconnected: true }));
  await addDevices(gladys);
  const button = (await contentOf(gladys)).components.find((c) => c.type === 'button');
  const ack = await gladys.fake.widgetAction(KEY, button.action.key, {}, { settings: {} });
  assert.equal(ack.success, true);
  assert.ok(gladys.fake.states.length > 0);
  const { items } = (await contentOf(gladys)).components.find((c) => c.type === 'status');
  assert.deepEqual(
    items.map((i) => i.value.fr ?? 'time'),
    ['Colis', 'time', 'Déconnectée'],
  );
});

test('an unknown widget action fails', async () => {
  const gladys = await startApp(fakeCloud({}));
  const ack = await gladys.fake.widgetAction(KEY, 'x', {}, { settings: {} });
  assert.equal(ack.success, false);
});
