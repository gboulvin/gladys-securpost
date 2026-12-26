// Client of the SecurPost cloud API. Never logs the token.
//
// ASSUMPTION: no public API description was provided with the project. The
// client expects `GET {api_url}/mailboxes/{id}` with a Bearer token, answering
// { mail_present: boolean, door_open: boolean, battery: 0-100, last_event_at: ISO date }.
// The base URL is a config field, so it can be corrected without a release.

const TIMEOUT_MS = 10_000;

/**
 * Read the current state of a mailbox.
 * @param {object} config normalized config
 * @param {typeof fetch} [fetchImpl] injected in the tests (no network)
 */
export async function fetchMailbox(config, fetchImpl = fetch) {
  const url = `${config.api_url}/mailboxes/${encodeURIComponent(config.mailbox_id)}`;
  const response = await fetchImpl(url, {
    headers: { Authorization: `Bearer ${config.api_token}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 401 || response.status === 403) {
    throw new Error('SecurPost refused the API token');
  }
  if (response.status === 404) {
    throw new Error('SecurPost mailbox not found: check the mailbox id');
  }
  if (!response.ok) {
    throw new Error(`SecurPost API error ${response.status}`);
  }
  const body = await response.json();
  const battery = Number(body.battery);
  return {
    mailPresent: body.mail_present === true,
    doorOpen: body.door_open === true,
    battery: Number.isFinite(battery) ? Math.min(100, Math.max(0, Math.round(battery))) : null,
    lastEventAt: typeof body.last_event_at === 'string' ? body.last_event_at : null,
  };
}
