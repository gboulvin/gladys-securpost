// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration: instantiates the SDK,
// registers the handlers (src/app.js) BEFORE connect(), then connects.
//
// The SDK reads the environment variables the Gladys supervisor gives to the
// container (GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN,
// GLADYS_INTEGRATION_SELECTOR), and handles the authentication and the
// reconnections.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { registerHandlers } from './src/app.js';

const gladys = new GladysIntegration();

// /data is the only writable volume of the container.
registerHandlers(gladys, { statePath: '/data/mailboxes.json' });

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the SecurPost integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
