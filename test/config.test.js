import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces types and trims the API url and mailbox id', () => {
  const config = normalizeConfig({
    poll_frequency: '600',
    mailbox_id: ' mb-1 ',
    api_url: 'https://x.test/v1/',
  });
  assert.equal(config.poll_frequency, 600);
  assert.equal(config.mailbox_id, 'mb-1');
  assert.equal(config.api_url, 'https://x.test/v1');
});

test('an invalid refresh interval falls back to the default', () => {
  assert.equal(
    normalizeConfig({ poll_frequency: 'abc' }).poll_frequency,
    DEFAULT_CONFIG.poll_frequency,
  );
});

test('the refresh interval stays within the manifest bounds', () => {
  assert.equal(normalizeConfig({ poll_frequency: 5 }).poll_frequency, 60);
  assert.equal(normalizeConfig({ poll_frequency: 99999 }).poll_frequency, 3600);
});

test('the OAuth tokens stored next to the configuration are left out', () => {
  assert.deepEqual(normalizeConfig({ oauth_access_token: 'secret' }), DEFAULT_CONFIG);
});
