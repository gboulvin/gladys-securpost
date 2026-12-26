// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST stay consistent with the manifest defaults.

export const DEFAULT_CONFIG = {
  api_url: 'https://api.securpost.io/v1',
  api_token: '',
  mailbox_id: '',
  // Seconds between two reads of the mailbox. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see createPoller).
  poll_frequency: 300,
  // Reserved key (not in config_schema), only sent when the manifest declares
  // both transports. SecurPost is cloud-only, so it is never read.
};

/**
 * Merge the user config with the defaults and force the types.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    api_url: String(raw.api_url || DEFAULT_CONFIG.api_url).replace(/\/+$/, ''),
    api_token: String(raw.api_token ?? ''),
    mailbox_id: String(raw.mailbox_id ?? '').trim(),
    poll_frequency: Number.isFinite(frequency) ? frequency : DEFAULT_CONFIG.poll_frequency,
  };
}

/** True when the user filled in what is needed to reach a mailbox. */
export function isConfigured(config) {
  return config.api_token !== '' && config.mailbox_id !== '';
}
