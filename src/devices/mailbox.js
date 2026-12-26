// -----------------------------------------------------------------------------
// Device type: SMART MAILBOX. One device per configured mailbox, read by
// polling the SecurPost cloud. State changes fire scene triggers.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { fetchMailbox } from '../securpost.js';

const DEVICE_TYPE = 'mailbox';
const logger = createLogger({ name: DEVICE_TYPE });

export const FEATURE = { MAIL: 'mail', DOOR: 'door', BATTERY: 'battery' };

// Scene trigger keys, declared in the manifest. Keys are forever.
export const MAIL_DELIVERED_TRIGGER = 'mail_delivered';
export const MAILBOX_EMPTIED_TRIGGER = 'mailbox_emptied';

// Last state seen by a poll, per mailbox: events fire on a TRANSITION only.
const lastPolled = new Map();
// Last read of any kind (poll, refresh), for the widget.
let lastRead = null;

export function getLastRead() {
  return lastRead;
}

export function resetMailboxState() {
  lastPolled.clear();
  lastRead = null;
}

export const mailbox = {
  key: DEVICE_TYPE,
  sceneTriggers: [MAIL_DELIVERED_TRIGGER, MAILBOX_EMPTIED_TRIGGER],

  // The platform id is the mailbox id the user copied from SecurPost.
  deviceExternalId(gladys, config) {
    return gladys.externalIds(DEVICE_TYPE, config.mailbox_id).device;
  },

  featureId(gladys, config, name) {
    return gladys.externalIds(DEVICE_TYPE, config.mailbox_id).feature(name);
  },

  buildDevice(gladys, config) {
    const ids = gladys.externalIds(DEVICE_TYPE, config.mailbox_id);
    return {
      name: 'SecurPost mailbox',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Mail present',
          external_id: ids.feature(FEATURE.MAIL),
          category: DEVICE_FEATURE_CATEGORIES.MOTION_SENSOR,
          type: DEVICE_FEATURE_TYPES.SENSOR.BINARY,
          min: 0,
          max: 1,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Door open',
          external_id: ids.feature(FEATURE.DOOR),
          category: DEVICE_FEATURE_CATEGORIES.OPENING_SENSOR,
          type: DEVICE_FEATURE_TYPES.SENSOR.BINARY,
          min: 0,
          max: 1,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Battery',
          external_id: ids.feature(FEATURE.BATTERY),
          category: DEVICE_FEATURE_CATEGORIES.BATTERY,
          type: DEVICE_FEATURE_TYPES.BATTERY.INTEGER,
          unit: DEVICE_FEATURE_UNITS.PERCENT,
          min: 0,
          max: 100,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
      ],
    };
  },

  actions: {
    async test_connection(gladys, { config, fetchImpl }) {
      const state = await fetchMailbox(config, fetchImpl);
      return {
        en: `SecurPost OK: ${state.mailPresent ? 'there is mail' : 'the mailbox is empty'}.`,
        fr: `SecurPost OK : ${state.mailPresent ? 'du courrier est présent' : 'la boîte est vide'}.`,
        de: `SecurPost OK: ${state.mailPresent ? 'Post vorhanden' : 'der Briefkasten ist leer'}.`,
        es: `SecurPost OK: ${state.mailPresent ? 'hay correo' : 'el buzón está vacío'}.`,
      };
    },
  },

  /**
   * Read the mailbox and publish its states. `emitEvents: false` is used by
   * the scene action and widget refreshes: an event must never be a
   * consequence of a received action (a scene would loop), and the next poll
   * still compares against the last POLLED state.
   */
  async read(gladys, config, { emitEvents = true, fetchImpl } = {}) {
    const ids = gladys.externalIds(DEVICE_TYPE, config.mailbox_id);
    const state = await fetchMailbox(config, fetchImpl);
    const states = [
      { device_feature_external_id: ids.feature(FEATURE.MAIL), state: state.mailPresent ? 1 : 0 },
      { device_feature_external_id: ids.feature(FEATURE.DOOR), state: state.doorOpen ? 1 : 0 },
    ];
    if (state.battery !== null) {
      states.push({
        device_feature_external_id: ids.feature(FEATURE.BATTERY),
        state: state.battery,
      });
    }
    await gladys.publishStates(states);
    lastRead = { ...state, at: new Date().toISOString() };

    if (emitEvents) {
      const before = lastPolled.get(config.mailbox_id);
      lastPolled.set(config.mailbox_id, state.mailPresent);
      // First poll after a start: no baseline, so no event.
      if (before !== undefined && before !== state.mailPresent) {
        const trigger = state.mailPresent ? MAIL_DELIVERED_TRIGGER : MAILBOX_EMPTIED_TRIGGER;
        logger.info(`Scene event ${trigger}`);
        const data = { device: ids.device };
        if (state.battery !== null) {
          data.battery = state.battery;
        }
        await gladys.publishSceneEvent(trigger, data);
      }
    }
    return state;
  },

  async onPoll(gladys, config) {
    await mailbox.read(gladys, config);
  },
};
