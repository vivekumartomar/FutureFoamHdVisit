import { buildApp } from './app.js';
import { loadEnvironment, readConfig } from './config.js';
import { createDatabaseConnection } from './database.js';

loadEnvironment();
try {
  const config = readConfig();
  const database = config.databaseUrl ? createDatabaseConnection(config.databaseUrl) : undefined;
  const app = buildApp({
    logger: { level: config.logLevel },
    settings: config.application,
    ...(database ? { database } : {}),
  });
  let shuttingDown = false;
  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    try {
      await app.close();
    } catch {
      app.log.error('API shutdown failed.');
      process.exitCode = 1;
    }
  };
  process.once('SIGINT', () => {
    void shutdown();
  });
  process.once('SIGTERM', () => {
    void shutdown();
  });
  await app.listen({ host: config.host, port: config.port });
} catch {
  // Avoid logging raw driver/config errors that may expose credentials.
  console.error('API startup failed. Check the local server configuration.');
  process.exitCode = 1;
}
