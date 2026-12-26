// Scene actions (manifest `scene_actions`). Triggers are fired by the device
// (src/devices/mailbox.js). A scene action never fires a scene event itself.

import { createLogger } from '@gladysassistant/integration-sdk';
import { mailbox } from './devices/mailbox.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the mailbox now and return what it says, for the next actions.
  async refresh_mailbox(gladys, { fields, context }) {
    logger.info('Scene action refresh_mailbox');
    const state = await mailbox.read(gladys, context, fields?.device, { emitEvents: false });
    return {
      mail_present: state.mailCount > 0,
      door_open: state.doorOpen,
      ...mailbox.describe(state),
    };
  },
};
