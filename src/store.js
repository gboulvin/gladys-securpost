// Last polled state of each mailbox, kept in /data (the only writable volume):
// a delivery made while the integration restarts is still noticed.

import { readFileSync } from 'node:fs';
import { rename, writeFile } from 'node:fs/promises';
import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'store' });

/** @param {string | null} path JSON file, null to keep the states in memory */
export function createStore(path = null) {
  let states = new Map();
  if (path) {
    try {
      states = new Map(Object.entries(JSON.parse(readFileSync(path, 'utf8'))));
    } catch (err) {
      if (err.code !== 'ENOENT') {
        logger.warn('Unreadable state file, starting from scratch', err.message);
      }
    }
  }
  // Writes run one after the other: two polls must not share the .tmp file.
  let writing = Promise.resolve();

  return {
    get: (id) => states.get(id),
    async set(id, state) {
      const changed = JSON.stringify(states.get(id)) !== JSON.stringify(state);
      states.set(id, state);
      if (!path || !changed) {
        return;
      }
      writing = writing.then(async () => {
        try {
          await writeFile(`${path}.tmp`, JSON.stringify(Object.fromEntries(states)));
          await rename(`${path}.tmp`, path);
        } catch (err) {
          logger.warn('Could not save the mailbox states', err.message);
        }
      });
      await writing;
    },
  };
}
