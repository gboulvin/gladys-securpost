import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { startApp, addDevices, fakeCloud } from './helpers.js';

const REDIRECT = 'https://gladys.test/oauth';
const TOKENS = { oauth_access_token: 'old', oauth_refresh_token: 'r1', oauth_expires_at: 0 };
const renewed = {
  status: 200,
  body: { access_token: 'new', refresh_token: 'r2', expires_in: 3600 },
};

test('the sign-in uses PKCE and stores the tokens', async () => {
  const cloud = fakeCloud({});
  cloud.validToken = 'new';
  cloud.tokenResponse = renewed;
  const gladys = await startApp(cloud, { config: {}, clientId: 'gladys' });
  const { data } = await gladys.fake.oauthAuthorizeUrl('account', REDIRECT);
  const url = new URL(data.authorize_url);
  assert.equal(url.origin + url.pathname, 'https://api.securpost.app/auth/api/oauth2/authorize');
  assert.equal(url.searchParams.get('client_id'), 'gladys');
  assert.equal(url.searchParams.get('redirect_uri'), REDIRECT);

  const state = url.searchParams.get('state');
  const ack = await gladys.fake.oauthCallback('account', {
    code: 'c',
    state,
    redirectUri: REDIRECT,
  });
  assert.equal(ack.success, true);
  const { params } = cloud.tokenCalls[0];
  assert.equal(params.grant_type, 'authorization_code');
  assert.equal(
    createHash('sha256').update(params.code_verifier).digest('base64url'),
    url.searchParams.get('code_challenge'),
  );
  assert.equal(gladys.fake.config.oauth_access_token, 'new');
  assert.equal(gladys.fake.config.oauth_refresh_token, 'r2');
  assert.equal(gladys.fake.connectionStatus.connected, true);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
});

test('a wrong or replayed state is refused', async () => {
  const cloud = fakeCloud({});
  cloud.tokenResponse = renewed;
  const gladys = await startApp(cloud, { config: {}, clientId: 'gladys' });
  const { data } = await gladys.fake.oauthAuthorizeUrl('account', REDIRECT);
  const state = new URL(data.authorize_url).searchParams.get('state');
  const callback = (s) =>
    gladys.fake.oauthCallback('account', { code: 'c', state: s, redirectUri: REDIRECT });
  assert.equal((await callback('forged')).success, false);
  assert.equal(cloud.tokenCalls.length, 0);
  assert.equal((await callback(state)).success, true);
  assert.equal((await callback(state)).success, false);
});

test('without a client id the sign-in says it is not available', async () => {
  const gladys = await startApp(fakeCloud({}), { clientId: '' });
  const ack = await gladys.fake.oauthAuthorizeUrl('account', REDIRECT);
  assert.equal(ack.success, false);
  assert.match(ack.error, /not available yet/);
});

test('a refused access token is renewed, and the request sent again', async () => {
  const cloud = fakeCloud({});
  cloud.validToken = 'new';
  cloud.tokenResponse = renewed;
  const gladys = await startApp(cloud, { config: TOKENS });
  assert.equal(gladys.fake.connectionStatus.connected, true);
  assert.deepEqual(
    cloud.apiCalls.map((c) => c.token),
    ['old', 'new'],
  );
  assert.equal(gladys.fake.config.oauth_refresh_token, 'r2');
});

test('an expired token is renewed once for parallel polls', async () => {
  const cloud = fakeCloud({}, { id: 'mb-2' });
  const gladys = await startApp(cloud, {
    config: { ...TOKENS, oauth_expires_at: Date.now() + 3_600_000 },
  });
  const devices = await addDevices(gladys);
  assert.equal(cloud.tokenCalls.length, 0);
  gladys.config.oauth_expires_at = Date.now() - 1;
  cloud.tokenResponse = renewed;
  await Promise.all(devices.map((d) => gladys.fake.poll(d)));
  assert.equal(cloud.tokenCalls.length, 1);
  assert.equal(cloud.apiCalls.at(-1).token, 'new');
});

test('a dead refresh token asks the user to act, an outage does not', async () => {
  const cloud = fakeCloud({});
  cloud.validToken = 'new';
  const dead = await startApp(cloud, { config: TOKENS });
  assert.match(dead.fake.connectionStatus.message.en, /refused the access token/);
  cloud.tokenResponse = { status: 503, body: {} };
  const outage = await startApp(cloud, { config: TOKENS });
  assert.match(outage.fake.connectionStatus.message.en, /cannot be reached/);
});

test('renewed tokens Gladys could not store are kept and stored later', async (t) => {
  const cloud = fakeCloud({});
  cloud.validToken = 'new';
  cloud.tokenResponse = renewed;
  const gladys = await startApp(cloud, { config: TOKENS, connect: false });
  const failing = t.mock.method(gladys, 'setConfig', async () => {
    throw new Error('down');
  });
  await gladys.connect();
  assert.equal(gladys.fake.connectionStatus.connected, true);
  failing.mock.restore();
  const [device] = await addDevices(gladys);
  await gladys.fake.poll(device);
  assert.equal(gladys.fake.config.oauth_refresh_token, 'r2');
  assert.equal(cloud.tokenCalls.length, 1);
});
