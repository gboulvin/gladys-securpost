import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, isConfigured, DEFAULT_CONFIG } from '../src/config.js';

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

test('isConfigured needs the token and the mailbox id', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
  assert.equal(isConfigured(normalizeConfig({ api_token: 't' })), false);
  assert.equal(isConfigured(normalizeConfig({ api_token: 't', mailbox_id: 'm' })), true);
});
