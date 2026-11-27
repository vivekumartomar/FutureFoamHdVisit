import { registerApplication, type ApplicationSettings } from './application/register.js';
import Fastify, { LogController } from 'fastify';
import type { HealthResponse, ReadinessResponse } from '@hd-visit/shared';
import type { DatabaseConnection } from './database.js';

export interface AppOptions {
  logger?: boolean | { level: string };
  database?: DatabaseConnection;
  settings?: ApplicationSettings;
}

export function buildApp({ logger = false, database, settings }: AppOptions = {}) {
  const app = Fastify({
    logger:
      typeof logger === 'object'
        ? {
            ...logger,
            redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers.set-cookie'],
          }
        : logger,
    logController: new LogController({ disableRequestLogging: true }),
  });

  app.get<{ Reply: HealthResponse }>('/api/v1/health', async () => ({ status: 'ok' }));

  app.get<{ Reply: ReadinessResponse }>('/api/v1/health/ready', async (_request, reply) => {
    reply.header('Cache-Control', 'no-store');
    if (!database) {
      return reply.code(503).send({
        status: 'unavailable',
        checks: { database: 'not_configured' },
      });
    }
    try {
      await database.ping();
      return { status: 'ok', checks: { database: 'up' } };
    } catch {
      return reply.code(503).send({ status: 'unavailable', checks: { database: 'down' } });
    }
  });

  if (database?.client && settings) {
    app.register(async (application) =>
      registerApplication(application, database.client!, settings),
    );
  }

  app.addHook('onClose', async () => {
    await database?.disconnect();
  });
  return app;
}
