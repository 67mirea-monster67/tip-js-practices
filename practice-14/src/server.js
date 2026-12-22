import { createApp } from './app.js';
import { readConfig } from './config.js';
import { createPool } from './db.js';
import { createPostgresStore } from './store.js';
import { createShutdown } from './lifecycle.js';
import { createLogger } from './logger.js';
import { once } from 'node:events';
let logger = createLogger();
let pool;
try {
  const config = readConfig();
  logger = createLogger({ level: config.logLevel });
  pool = createPool(config.connectionString, logger);
  const store = createPostgresStore(pool);
  await store.ping();
  const server = createApp({
    store,
    logger,
    enableDebugReset: config.enableDebugReset,
    releaseVersion: config.releaseVersion,
  }).listen(config.port, config.host);
  await once(server, 'listening');
  logger.info('listening', { port: config.port, version: config.releaseVersion });
  const shutdown = createShutdown({ server, pool, logger });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, async () => {
      try {
        await shutdown(signal);
        process.exitCode = 0;
      } catch {
        logger.error('shutdown_failed', { signal });
        process.exitCode = 1;
        server.closeAllConnections();
        setTimeout(() => process.exit(1), 100).unref();
      }
    });
  }
} catch {
  logger.error('startup_failed');
  process.exitCode = 1;
  await pool?.end();
}
