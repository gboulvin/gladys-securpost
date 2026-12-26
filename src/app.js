// Handlers of the integration, apart from index.js so that the tests run them
// against the SDK's fake Gladys. No hardware logic here.

import { logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './config.js';
import { SecurPostError } from './errors.js';
import { buildDiscoveredDevices, createPoller } from './devices/index.js';
import { mailbox } from './devices/mailbox.js';
import { SCENE_ACTIONS } from './scenes.js';
import { createClient } from './securpost.js';
import { createSession } from './session.js';
import { createStore } from './store.js';
import { WIDGETS, refreshWidgets } from './widgets.js';

// These say something about one request, not about the link to SecurPost.
const REQUEST_ERRORS = ['not_found', 'choose_mailbox'];

/**
 * Register every handler. Call it before `gladys.connect()`.
 * @param {import('@gladysassistant/integration-sdk').GladysIntegration} gladys
 * @param {{ fetchImpl?: typeof fetch, statePath?: string | null, clientId?: string }} [options]
 */
export function registerHandlers(gladys, { fetchImpl, statePath = null, clientId } = {}) {
  const session = createSession(gladys, { fetchImpl, clientId });
  const client = createClient(gladys, session, { fetchImpl });
  const context = { session, client, store: createStore(statePath), lastReads: new Map() };
  const pollDevice = createPoller();
  const transports = new Map();
  let lastStatus = null;

  // Status shown in the Configuration screen, sent when it changes only.
  async function reportStatus(err) {
    if (err && (!(err instanceof SecurPostError) || REQUEST_ERRORS.includes(err.code))) {
      return;
    }
    const status = err ? err.code : 'ok';
    if (status === lastStatus) {
      return;
    }
    try {
      if (err) {
        await gladys.setConnectionStatus(false, err.texts);
      } else {
        await gladys.setConnectionStatus(true);
      }
      lastStatus = status;
    } catch (statusError) {
      logger.warn('Could not publish the connection status', statusError.message);
    }
  }

  /** Run a call to SecurPost and reflect its outcome in the status. */
  async function tracked(run) {
    try {
      const result = await run();
      await reportStatus(null);
      return result;
    } catch (err) {
      await reportStatus(err);
      throw err;
    }
  }

  // The badge is a detail: failing to publish it must not fail a poll.
  async function publishTransports(mailboxes) {
    const changed = mailboxes
      .map((state) => mailbox.transportOf(gladys, state))
      .filter((entry) => transports.get(entry.external_id) !== entry.transport);
    if (changed.length === 0) {
      return;
    }
    try {
      await gladys.publishTransports(changed);
      changed.forEach((entry) => transports.set(entry.external_id, entry.transport));
    } catch (err) {
      logger.warn('Could not publish the transports', err.message);
    }
  }

  /** List the mailboxes of the account and publish them for discovery. */
  async function discover() {
    if (!session.isConfigured()) {
      await gladys.publishDiscoveredDevices([]);
    }
    const mailboxes = await client.listMailboxes();
    const config = normalizeConfig(gladys.config);
    await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config, mailboxes));
    await publishTransports(mailboxes);
    return mailboxes;
  }

  async function synchronize() {
    try {
      await tracked(discover);
    } catch (err) {
      logger.warn(`Synchronization failed: ${err.message}`);
    }
    refreshWidgets(gladys);
  }

  gladys.onScanRequest(() => tracked(discover));

  // Gladys polls once a minute; the poller applies the interval of the user.
  gladys.onPoll(async (device) => {
    if (!session.isConfigured()) {
      return;
    }
    const config = normalizeConfig(gladys.config);
    let state;
    try {
      state = await pollDevice(gladys, context, device, config);
    } catch (err) {
      logger.warn(`Poll of ${device.external_id} failed: ${err.message}`);
      await reportStatus(err);
      throw err;
    }
    // A skipped poll says nothing about the connection.
    if (state) {
      await reportStatus(null);
      await publishTransports([state]);
      refreshWidgets(gladys);
    }
  });

  gladys.onAction('test_connection', async () => {
    const { length: n } = await tracked(discover);
    return {
      en: `Connected to SecurPost, mailboxes found: ${n}.`,
      fr: `Connecté à SecurPost, boîtes trouvées : ${n}.`,
      de: `Mit SecurPost verbunden, gefundene Briefkästen: ${n}.`,
      es: `Conectado a SecurPost, buzones encontrados: ${n}.`,
    };
  });

  gladys.onOAuthAuthorizeUrl(async (_key, redirectUri) => session.authorizeUrl(redirectUri));
  gladys.onOAuthCallback(async (_key, params) => {
    await session.completeSignIn(params);
    await synchronize();
  });

  for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
    gladys.onSceneAction(actionKey, (fields) =>
      tracked(() => handler(gladys, { fields, context })),
    );
  }

  for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
    gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, context }));
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      tracked(() => widget.action(gladys, { actionKey, params, settings, context })),
    );
  }

  // The SDK has already updated `gladys.config` when these two run.
  gladys.onConfigUpdated(synchronize);
  gladys.on('connected', async () => {
    // Gladys may have restarted: publish the status and the badges again.
    lastStatus = null;
    transports.clear();
    await synchronize();
  });
}

// Actions of the manifest handled above.
export const ACTION_KEYS = ['test_connection'];
