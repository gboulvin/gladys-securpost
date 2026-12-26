// Device registry: one blueprint per device type, plus the dispatch helpers.

import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { mailbox } from './mailbox.js';

export const DEVICE_BLUEPRINTS = [mailbox];

// Every scene trigger key the devices fire: each must be in the manifest.
export const SCENE_TRIGGER_KEYS = DEVICE_BLUEPRINTS.flatMap((bp) => bp.sceneTriggers ?? []);

/** Discovery payload: every mailbox of the account, or the configured one. */
export function buildDiscoveredDevices(gladys, config, mailboxes) {
  return mailboxes
    .filter((state) => config.mailbox_id === '' || state.id === config.mailbox_id)
    .map((state) => mailbox.buildDevice(gladys, state));
}

export function findBlueprintByDevice(gladys, device) {
  return DEVICE_BLUEPRINTS.find((bp) => bp.owns(gladys, device.external_id));
}

// Gladys' poll ticks drift by a few ms: a read due within the next half-minute
// runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * Create the `onPoll` dispatcher: Gladys polls once a minute, the user's
 * `poll_frequency` is applied by skipping polls. Resolves the state read, or
 * null when the poll was skipped. A failed read is tried again a minute later.
 */
export function createPoller() {
  const lastReads = new Map();
  return async function pollDevice(gladys, context, device, config) {
    const blueprint = findBlueprintByDevice(gladys, device);
    if (!blueprint) {
      return null;
    }
    const now = Date.now();
    const lastRead = lastReads.get(device.external_id);
    if (
      lastRead !== undefined &&
      now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return null;
    }
    const state = await blueprint.onPoll(gladys, context, device.external_id);
    lastReads.set(device.external_id, now);
    return state;
  };
}
