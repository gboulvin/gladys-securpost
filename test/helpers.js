// Shared test helpers: a fake SecurPost cloud, no network.
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { registerHandlers } from '../src/app.js';

export const CONFIG_VALUES = { api_token: 'tok' };

/** One mailbox in the format of GET /integrations/v1/devices. */
export function apiMailbox({
  id = 'mb-1',
  name = 'Home',
  count = 0,
  content = count > 0 ? 'LETTER' : 'EMPTY',
  door = false,
  battery = 90,
  low = false,
  disconnected = false,
} = {}) {
  return {
    id,
    name,
    availableBatchCount: count,
    disconnected,
    battery: { level: battery, low },
    lastEvent: {
      id: 'evt-1',
      trigger: 'DETECTION',
      deviceState: door ? 'MAILBOX_OPEN' : 'MAILBOX_CLOSED',
      deviceContent: content,
      createdAt: '2026-01-01T10:00:00Z',
    },
  };
}

const json = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

/**
 * A SecurPost cloud to edit between two calls: `mailboxes`, `status` (API),
 * `validToken` (null: any), `tokenResponse` (OAuth2 token endpoint).
 */
export function fakeCloud(...mailboxes) {
  const cloud = {
    mailboxes: mailboxes.map(apiMailbox),
    status: 200,
    validToken: null,
    tokenResponse: { status: 400, body: {} },
    apiCalls: [],
    tokenCalls: [],
    async fetchImpl(url, options) {
      if (cloud.networkError) {
        throw new TypeError('fetch failed');
      }
      if (url.endsWith('/oauth2/token')) {
        cloud.tokenCalls.push({
          url,
          params: Object.fromEntries(new URLSearchParams(options.body)),
        });
        return json(cloud.tokenResponse.status, cloud.tokenResponse.body);
      }
      const token = options.headers.Authorization.replace('Bearer ', '');
      cloud.apiCalls.push({ url, token });
      if (cloud.validToken !== null && token !== cloud.validToken) {
        return json(401, {});
      }
      return json(cloud.status, cloud.mailboxes);
    },
  };
  return cloud;
}

/** The whole integration, connected to a fake Gladys and a fake SecurPost. */
export async function startApp(cloud, { config = CONFIG_VALUES, connect = true, ...options } = {}) {
  const gladys = createFakeGladys({ config });
  registerHandlers(gladys, { fetchImpl: cloud.fetchImpl, ...options });
  if (connect) {
    await gladys.connect();
  }
  return gladys;
}

/** The user adds the discovered devices to Gladys. */
export async function addDevices(gladys) {
  const devices = gladys.fake.discoveredDevices;
  for (const device of devices) {
    await gladys.fake.deviceCreated(device);
  }
  return devices;
}
