import { createApp } from './app.js';
import { readConfig } from './config.js';
import { createPool } from './db.js';
import { createLogger } from './logger.js';
import { createShutdown } from './lifecycle.js';
import { createPostgresStore } from './store.js';

let pool;
let logger;

try {
  const config = readConfig();
  logger = createLogger({ level: config.logLevel });
  pool = createPool(config.connectionString);
  const store = createPostgresStore(pool);
  await store.ping();

  const app = createApp({
    store,
    enableDebugReset: config.enableDebugReset,
    logger,
    releaseVersion: config.releaseVersion,
    corsOrigin: config.corsOrigin,
  });
  const server = app.listen(config.port, config.host, () => {
    logger.info('server_started', {
      host: config.host,
      port: config.port,
      environment: config.environment,
      releaseVersion: config.releaseVersion,
    });
  });
  server.on('error', (error) => {
    logger.error('server_error', {
      reason: error.code === 'EADDRINUSE' ? 'PORT_IN_USE' : error.message,
      port: config.port,
    });
    process.exitCode = 1;
  });

  const shutdown = createShutdown({ server, pool, logger });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      logger.info('shutdown_started', { signal });
      shutdown(signal)
        .then(() => {
          process.exitCode = 0;
        })
        .catch(() => {
          process.exitCode = 1;
        })
        .finally(() => process.exit());
    });
  }
} catch (error) {
  // Если конфигурация не прочитана, логгера ещё нет: пишем в stderr,
  // иначе причина отказа запуска теряется.
  if (logger) {
    logger.error('startup_failed', { reason: error.message });
  } else {
    process.stderr.write(`API не запущен: ${error.message}\n`);
  }
  if (pool) {
    await pool.end().catch(() => {});
  }
  process.exitCode = 1;
}
