// Shared test helpers: a fake SecurPost API, no network.
export function fakeFetch(body, status = 200) {
  const calls = [];
  const impl = async (url, options) => {
    calls.push({ url, options });
    return { ok: status >= 200 && status < 300, status, json: async () => body };
  };
  impl.calls = calls;
  return impl;
}

export const CONFIG_VALUES = { api_token: 'tok', mailbox_id: 'mb-1' };

/** Body of GET /integrations/v1/devices for the mailbox of CONFIG_VALUES. */
export function devicesBody({ mail = false, door = false, battery = 90 } = {}) {
  return [
    {
      id: CONFIG_VALUES.mailbox_id,
      name: 'Home',
      availableBatchCount: mail ? 1 : 0,
      disconnected: false,
      battery: { level: battery, low: false },
      lastEvent: {
        id: 'evt-1',
        trigger: 'DETECTION',
        deviceState: door ? 'MAILBOX_OPEN' : 'MAILBOX_CLOSED',
        deviceContent: mail ? 'LETTER' : 'EMPTY',
        createdAt: '2026-01-01T10:00:00Z',
      },
    },
  ];
}
