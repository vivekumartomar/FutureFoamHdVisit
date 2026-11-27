import { localImageStorage } from './storage.js';
import type { FastifyInstance } from 'fastify';
import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import multipart from '@fastify/multipart';
import type { PrismaClient } from '../generated/prisma/client.js';
import { registerSessions, type SessionSettings } from '../auth/sessions.js';
import { registerFeatureRoutes, objectCode, type FeatureSettings } from './routes.js';
import { registerImages, maxImageBytes } from './images.js';
import { AppError } from './errors.js';
import { MESSAGES } from '@hd-visit/shared';
export interface ApplicationSettings extends SessionSettings, FeatureSettings {
  imageRoot: string;
}
export async function registerApplication(
  app: FastifyInstance,
  db: PrismaClient,
  settings: ApplicationSettings,
) {
  await app.register(cookie);
  await app.register(rateLimit, { global: false });
  await app.register(multipart, { limits: { fileSize: maxImageBytes, files: 1, fields: 0 } });
  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError)
      return reply.code(error.statusCode).send({
        error: {
          code: error.code,
          message: error.message,
          ...(error.fields ? { fields: error.fields } : {}),
        },
      });
    const code = objectCode(error);
    if (code === 'P2002') {
      const body =
        typeof request.body === 'object' && request.body !== null
          ? (request.body as Record<string, unknown>)
          : {};
      const message = request.url.startsWith('/api/v1/stores')
        ? `Store already exists with number ${String(body.storeNumber ?? '')}.`
        : MESSAGES.userExists;
      return reply.code(409).send({ error: { code: 'DUPLICATE', message } });
    }
    if (code === 'P2003')
      return reply.code(409).send({
        error: {
          code: 'DEPENDENCIES',
          message: 'This record has dependent records and cannot be deleted.',
        },
      });
    if (code === 'FST_REQ_FILE_TOO_LARGE')
      return reply
        .code(413)
        .send({ error: { code: 'IMAGE_TOO_LARGE', message: 'The maximum image size is 10 MB.' } });
    const status = error instanceof Error && 'statusCode' in error ? Number(error.statusCode) : 500;
    if (status === 429)
      return reply.code(429).send({
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many sign-in attempts. Please try again later.',
        },
      });
    if (status >= 400 && status < 500)
      return reply
        .code(status)
        .send({ error: { code: 'INVALID_REQUEST', message: MESSAGES.invalid } });
    app.log.error({ code }, 'Application request failed.');
    return reply
      .code(500)
      .send({ error: { code: 'INTERNAL_ERROR', message: 'The request could not be completed.' } });
  });
  app.addHook('onSend', async (_request, reply) => {
    reply.header('Cache-Control', 'no-store').header('X-Content-Type-Options', 'nosniff');
  });
  await registerSessions(app, db, settings);
  registerFeatureRoutes(app, db, settings);
  registerImages(app, db, localImageStorage(settings.imageRoot));
}
