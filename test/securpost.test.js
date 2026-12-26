import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchMailbox } from '../src/securpost.js';
import { normalizeConfig } from '../src/config.js';
import { fakeFetch, CONFIG_VALUES } from './helpers.js';

const config = normalizeConfig(CONFIG_VALUES);

test('fetchMailbox parses the answer and sends the token as a Bearer', async () => {
  const f = fakeFetch({
    mail_present: true,
    door_open: false,
    battery: 87.4,
    last_event_at: '2026-01-01T10:00:00Z',
  });
  const state = await fetchMailbox(config, f);
  assert.deepEqual(state, {
    mailPresent: true,
    doorOpen: false,
    battery: 87,
    lastEventAt: '2026-01-01T10:00:00Z',
  });
  assert.match(f.calls[0].url, /\/mailboxes\/mb-1$/);
  assert.equal(f.calls[0].options.headers.Authorization, 'Bearer tok');
});

test('a missing battery is null and out-of-range values are clamped', async () => {
  assert.equal((await fetchMailbox(config, fakeFetch({}))).battery, null);
  assert.equal((await fetchMailbox(config, fakeFetch({ battery: 250 }))).battery, 100);
});

test('errors are explicit and never contain the token', async () => {
  await assert.rejects(fetchMailbox(config, fakeFetch({}, 401)), /refused the API token/);
  await assert.rejects(fetchMailbox(config, fakeFetch({}, 404)), /not found/);
  await assert.rejects(
    fetchMailbox(config, fakeFetch({}, 500)),
    (e) => /500/.test(e.message) && !e.message.includes('tok'),
  );
});
