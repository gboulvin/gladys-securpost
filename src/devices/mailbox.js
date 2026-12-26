// -----------------------------------------------------------------------------
// Device type: SMART MAILBOX. One device per mailbox of the SecurPost account,
// read by polling the SecurPost cloud. State changes fire scene triggers.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
  DEVICE_TRANSPORTS,
} from '@gladysassistant/integration-sdk';
import { SecurPostError } from '../errors.js';

const DEVICE_TYPE = 'mailbox';
const logger = createLogger({ name: DEVICE_TYPE });

// Feature keys. Keys are forever.
export const FEATURE = {
  MAIL: 'mail',
  COUNT: 'count',
  CONTENT: 'content',
  DOOR: 'door',
  BATTERY: 'battery',
  BATTERY_LOW: 'battery_low',
};

// Scene trigger keys, declared in the manifest. Keys are forever.
export const MAIL_DELIVERED_TRIGGER = 'mail_delivered';
export const MAILBOX_EMPTIED_TRIGGER = 'mailbox_emptied';
export const BATTERY_LOW_TRIGGER = 'battery_low';
export const MAILBOX_DISCONNECTED_TRIGGER = 'mailbox_disconnected';

const sensor = (ids, key, name, category, type, max) => ({
  name,
  external_id: ids.feature(key),
  category,
  type,
  min: 0,
  max,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

/** The triggers of a transition. `before` is undefined on the very first poll. */
function transitions(before, state) {
  if (before === undefined) {
    return [];
  }
  const triggers = [];
  // On the count, not on "is there mail": a second delivery in a box that was
  // not emptied is a delivery too.
  if (state.mailCount > before.mailCount) {
    triggers.push(MAIL_DELIVERED_TRIGGER);
  } else if (state.mailCount === 0 && before.mailCount > 0) {
    triggers.push(MAILBOX_EMPTIED_TRIGGER);
  }
  // Only the bad transition fires: recovering is not an alert.
  if (state.batteryLow && !before.batteryLow) {
    triggers.push(BATTERY_LOW_TRIGGER);
  }
  if (state.disconnected && !before.disconnected) {
    triggers.push(MAILBOX_DISCONNECTED_TRIGGER);
  }
  return triggers;
}

export const mailbox = {
  key: DEVICE_TYPE,
  sceneTriggers: [
    MAIL_DELIVERED_TRIGGER,
    MAILBOX_EMPTIED_TRIGGER,
    BATTERY_LOW_TRIGGER,
    MAILBOX_DISCONNECTED_TRIGGER,
  ],

  // The platform id is the `id` of the mailbox in the SecurPost API.
  deviceExternalId(gladys, id) {
    return gladys.externalIds(DEVICE_TYPE, id).device;
  },

  owns(gladys, externalId) {
    return externalId.startsWith(gladys.externalId(`${DEVICE_TYPE}:`));
  },

  buildDevice(gladys, state) {
    const ids = gladys.externalIds(DEVICE_TYPE, state.id);
    const { SENSOR, TEXT, BATTERY, BATTERY_LOW, INPUT } = DEVICE_FEATURE_TYPES;
    const CATEGORY = DEVICE_FEATURE_CATEGORIES;
    return {
      name: state.name || 'SecurPost mailbox',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        // Gladys has no mailbox category: `input` is its generic on/off input.
        sensor(ids, FEATURE.MAIL, 'Mail present', CATEGORY.INPUT, INPUT.BINARY, 1),
        sensor(ids, FEATURE.COUNT, 'Mail waiting', CATEGORY.COUNTER_SENSOR, SENSOR.INTEGER, 100),
        sensor(ids, FEATURE.CONTENT, 'Content', CATEGORY.TEXT, TEXT.TEXT, 0),
        sensor(ids, FEATURE.DOOR, 'Door open', CATEGORY.OPENING_SENSOR, SENSOR.BINARY, 1),
        {
          ...sensor(ids, FEATURE.BATTERY, 'Battery', CATEGORY.BATTERY, BATTERY.INTEGER, 100),
          unit: DEVICE_FEATURE_UNITS.PERCENT,
        },
        sensor(
          ids,
          FEATURE.BATTERY_LOW,
          'Battery low',
          CATEGORY.BATTERY_LOW,
          BATTERY_LOW.BINARY,
          1,
        ),
      ],
    };
  },

  /**
   * Read a mailbox and publish its states. `emitEvents: false` is used by the
   * scene action and the widget: an event must never be a consequence of a
   * received action (a scene would loop), and the next poll still compares
   * against the last POLLED state.
   * @param {object} gladys
   * @param {{ client: object, store: object, lastReads: Map<string, object> }} context
   * @param {string} [externalId] optional when the account has a single mailbox
   */
  async read(gladys, { client, store, lastReads }, externalId, { emitEvents = true } = {}) {
    const mailboxes = await client.listMailboxes();
    let state;
    if (externalId) {
      state = mailboxes.find((m) => mailbox.deviceExternalId(gladys, m.id) === externalId);
      if (!state) {
        throw new SecurPostError('not_found');
      }
    } else if (mailboxes.length === 1) {
      [state] = mailboxes;
    } else {
      throw new SecurPostError('choose_mailbox');
    }

    const ids = gladys.externalIds(DEVICE_TYPE, state.id);
    const value = (key, number) => ({
      device_feature_external_id: ids.feature(key),
      state: Number(number),
    });
    const states = [
      value(FEATURE.MAIL, state.mailCount > 0),
      value(FEATURE.COUNT, state.mailCount),
      value(FEATURE.DOOR, state.doorOpen),
      value(FEATURE.BATTERY_LOW, state.batteryLow),
    ];
    if (state.battery !== null) {
      states.push(value(FEATURE.BATTERY, state.battery));
    }
    if (state.content !== null) {
      states.push({
        device_feature_external_id: ids.feature(FEATURE.CONTENT),
        text: state.content,
      });
    }
    await gladys.publishStates(states);
    lastReads.set(ids.device, { ...state, at: new Date().toISOString() });

    if (emitEvents) {
      const triggers = transitions(store.get(state.id), state);
      await store.set(state.id, {
        mailCount: state.mailCount,
        batteryLow: state.batteryLow,
        disconnected: state.disconnected,
      });
      for (const trigger of triggers) {
        logger.info(`Scene event ${trigger}`);
        await gladys.publishSceneEvent(trigger, {
          device: ids.device,
          ...mailbox.describe(state),
        });
      }
    }
    return state;
  },

  /** Scene variables shared by the triggers and the scene action. */
  describe(state) {
    const data = { mail_count: state.mailCount };
    // An unknown value is left out: 0 % would start a "battery low" scene.
    if (state.battery !== null) {
      data.battery = state.battery;
    }
    if (state.content !== null) {
      data.content = state.content;
    }
    return data;
  },

  /** Badge of the device card: the box itself can lose the SecurPost cloud. */
  transportOf(gladys, state) {
    return {
      external_id: mailbox.deviceExternalId(gladys, state.id),
      transport: state.disconnected ? DEVICE_TRANSPORTS.UNREACHABLE : DEVICE_TRANSPORTS.CLOUD,
    };
  },

  async onPoll(gladys, context, externalId) {
    return mailbox.read(gladys, context, externalId);
  },
};
