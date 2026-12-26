// Client of the SecurPost cloud API. Never logs the token.
//
// Wire format taken from the official Home Assistant integration
// (NovleeSAS/securpost-integration-ha): `GET {api_url}/integrations/v1/devices`
// with a Bearer token answers a list of
// { id, name, availableBatchCount, disconnected, battery: { level, low },
//   lastEvent: { id, trigger, deviceState: MAILBOX_OPEN|MAILBOX_CLOSED|UNKNOWN,
//                deviceContent: LETTER|PARCEL|EMPTY|UNKNOWN, createdAt } | null }.
// The official client signs in with OAuth2 (PKCE, client id "home-assistant",
// reserved to that integration), so here the user pastes an access token.

const TIMEOUT_MS = 10_000;

/**
 * Read the current state of the configured mailbox.
 * @param {object} config normalized config
 * @param {typeof fetch} [fetchImpl] injected in the tests (no network)
 */
export async function fetchMailbox(config, fetchImpl = fetch) {
  const response = await fetchImpl(`${config.api_url}/integrations/v1/devices`, {
    headers: { Authorization: `Bearer ${config.api_token}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 401 || response.status === 403) {
    throw new Error('SecurPost refused the API token');
  }
  if (!response.ok) {
    throw new Error(`SecurPost API error ${response.status}`);
  }
  const devices = await response.json();
  const device = Array.isArray(devices)
    ? devices.find((d) => String(d?.id) === config.mailbox_id)
    : undefined;
  if (!device) {
    throw new Error('SecurPost mailbox not found: check the mailbox id');
  }
  const battery = Number(device.battery?.level);
  // The API reports a count of batches of mail waiting in the box.
  return {
    mailPresent: Number(device.availableBatchCount) > 0,
    doorOpen: device.lastEvent?.deviceState === 'MAILBOX_OPEN',
    battery:
      device.battery?.level != null && Number.isFinite(battery)
        ? Math.min(100, Math.max(0, Math.round(battery)))
        : null,
    disconnected: device.disconnected === true,
    batteryLow: device.battery?.low === true,
    lastEventAt:
      typeof device.lastEvent?.createdAt === 'string' ? device.lastEvent.createdAt : null,
  };
}
