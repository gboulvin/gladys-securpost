// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST stay consistent with the manifest defaults.

export const DEFAULT_CONFIG = {
  api_url: 'https://api.securpost.app',
  api_token: '',
  // Optional: restrict the discovery to one mailbox of the account.
  mailbox_id: '',
  // Seconds between two reads of a mailbox. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see createPoller).
  poll_frequency: 300,
};

const MIN_POLL_FREQUENCY = 60;
const MAX_POLL_FREQUENCY = 3600;

/**
 * Keep the known keys only (the OAuth tokens stored next to them belong to
 * src/session.js), merged with the defaults and with the right types.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    api_url: String(raw.api_url || DEFAULT_CONFIG.api_url)
      .trim()
      .replace(/\/+$/, ''),
    api_token: String(raw.api_token ?? '').trim(),
    mailbox_id: String(raw.mailbox_id ?? '').trim(),
    poll_frequency: Number.isFinite(frequency)
      ? Math.min(MAX_POLL_FREQUENCY, Math.max(MIN_POLL_FREQUENCY, frequency))
      : DEFAULT_CONFIG.poll_frequency,
  };
}
