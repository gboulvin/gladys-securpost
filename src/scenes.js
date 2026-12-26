// Scene actions (manifest `scene_actions`). Triggers are fired by the device
// (src/devices/mailbox.js). A scene action never fires a scene event itself.

import { createLogger } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { mailbox } from './devices/mailbox.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the mailbox now and return what it says, for the next actions.
  async refresh_mailbox(gladys, { config, fetchImpl }) {
    logger.info('Scene action refresh_mailbox');
    if (!isConfigured(config)) {
      throw new Error('SecurPost is not configured: fill in the API token and the mailbox id');
    }
    const state = await mailbox.read(gladys, config, { emitEvents: false, fetchImpl });
    return {
      mail_present: state.mailPresent,
      door_open: state.doorOpen,
      battery: state.battery ?? 0,
    };
  },
};
