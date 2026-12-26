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
