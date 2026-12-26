// Client of the SecurPost cloud API. Never logs the token.
//
// Wire format taken from the official Home Assistant integration
// (NovleeSAS/securpost-integration-ha): `GET {api_url}/integrations/v1/devices`
// with a Bearer token answers the list of the mailboxes of the account:
// { id, name, availableBatchCount, disconnected, battery: { level, low },
//   lastEvent: { id, trigger, deviceState: MAILBOX_OPEN|MAILBOX_CLOSED|UNKNOWN,
//                deviceContent: LETTER|PARCEL|EMPTY|UNKNOWN, createdAt } | null }.

import { normalizeConfig } from './config.js';
import { SecurPostError } from './errors.js';

const TIMEOUT_MS = 10_000;
const CONTENTS = ['letter', 'parcel', 'empty', 'unknown'];

function parseMailbox(device) {
  const level = device.battery?.level;
  const battery = level == null ? NaN : Number(level);
  const content = String(device.lastEvent?.deviceContent ?? '').toLowerCase();
  return {
    id: String(device.id),
    name: typeof device.name === 'string' ? device.name.trim() : '',
    // Deliveries waiting in the box, like the badge of the mobile app.
    mailCount: Math.max(0, Math.trunc(Number(device.availableBatchCount)) || 0),
    // Last thing detected in the box, null when the API does not say.
    content: CONTENTS.includes(content) ? content : null,
    doorOpen: device.lastEvent?.deviceState === 'MAILBOX_OPEN',
    battery: Number.isFinite(battery) ? Math.min(100, Math.max(0, Math.round(battery))) : null,
    batteryLow: device.battery?.low === true,
    disconnected: device.disconnected === true,
  };
}

/**
 * @param {import('@gladysassistant/integration-sdk').GladysIntegration} gladys
 * @param {ReturnType<import('./session.js').createSession>} session
 * @param {{ fetchImpl?: typeof fetch }} [options] fetch is injected in the tests
 */
export function createClient(gladys, session, { fetchImpl = fetch } = {}) {
  async function get(path, token) {
    const { api_url: apiUrl } = normalizeConfig(gladys.config);
    try {
      return await fetchImpl(`${apiUrl}${path}`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      // The name only: the message of a fetch error can quote the header.
      throw new SecurPostError('unavailable', err.name);
    }
  }

  return {
    /** Current state of every mailbox of the account. */
    async listMailboxes() {
      const path = '/integrations/v1/devices';
      const token = await session.getToken();
      let response = await get(path, token);
      if (response.status === 401) {
        const renewed = await session.renewToken(token);
        if (renewed) {
          response = await get(path, renewed);
        }
      }
      if (response.status === 401 || response.status === 403) {
        throw new SecurPostError('auth', `HTTP ${response.status}`);
      }
      if (!response.ok) {
        throw new SecurPostError('unavailable', `HTTP ${response.status}`);
      }
      const devices = await response.json().catch(() => null);
      if (!Array.isArray(devices)) {
        throw new SecurPostError('unavailable', 'unexpected response');
      }
      return devices.filter((device) => device?.id != null).map(parseMailbox);
    },
  };
}
