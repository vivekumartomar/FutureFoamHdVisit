import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { PrismaClient } from '../generated/prisma/client.js';
import type { CurrentUser } from '@hd-visit/shared';
import { MESSAGES } from '@hd-visit/shared';
import { currentUser } from '../application/queries.js';
import { AppError } from '../application/errors.js';
import { keys, object, text } from '../application/validation.js';
import { verifyPassword, hashPassword } from './password.js';

declare module 'fastify' {
  interface FastifyRequest {
    actor: CurrentUser | null;
    sessionHash: string | null;
    csrfToken: string | null;
  }
}
export interface SessionSettings {
  secureCookies: boolean;
  appOrigin: string;
  sessionHours: number;
}
export const sessionCookie = 'hd_visit_session';
export const digest = (value: string) => createHash('sha256').update(value).digest('hex');
export function safeEqual(a: string, b: string): boolean {
  const one = Buffer.from(a);
  const two = Buffer.from(b);
  return one.length === two.length && timingSafeEqual(one, two);
}
export function requireActor(request: FastifyRequest): CurrentUser {
  if (!request.actor) throw new AppError(401, 'UNAUTHENTICATED', 'Please sign in.');
  return request.actor;
}
export async function registerSessions(
  app: FastifyInstance,
  db: PrismaClient,
  settings: SessionSettings,
) {
  app.decorateRequest('actor', null);
  app.decorateRequest('sessionHash', null);
  app.decorateRequest('csrfToken', null);
  const dummyHash = await hashPassword(randomBytes(32).toString('hex'));
  app.addHook('preHandler', async (request) => {
    const token = request.cookies[sessionCookie];
    if (!token || !/^[a-f0-9]{64}$/.test(token)) return;
    const hash = digest(token);
    const session = await db.session.findUnique({
      where: { tokenHash: hash },
      include: { user: true },
    });
    if (!session || session.expiresAt <= new Date()) return;
    request.actor = currentUser(session.user);
    request.sessionHash = hash;
    request.csrfToken = session.csrfToken;
  });
  app.addHook('preHandler', async (request) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return;
    const origin = request.headers.origin;
    if (
      origin &&
      ![
        settings.appOrigin,
        ...(!settings.secureCookies ? ['http://localhost:5173', 'http://127.0.0.1:5173'] : []),
      ].includes(origin)
    )
      throw new AppError(403, 'ORIGIN_REJECTED', 'Request not permitted.');
    if (request.routeOptions.url === '/api/v1/auth/login') return;
    requireActor(request);
    const csrf = request.headers['x-csrf-token'];
    if (typeof csrf !== 'string' || !request.csrfToken || !safeEqual(csrf, request.csrfToken))
      throw new AppError(403, 'CSRF_REJECTED', 'Request not permitted.');
  });
  app.post(
    '/api/v1/auth/login',
    { config: { rateLimit: { max: 10, timeWindow: '15 minutes' } } },
    async (request, reply) => {
      const body = object(request.body);
      keys(body, ['userId', 'password']);
      const userId = text(body.userId, 'userId', 50);
      const password = text(body.password, 'password', 128);
      const user = await db.user.findUnique({
        where: { userIdNormalized: userId.toLowerCase() },
        include: { credential: true },
      });
      const valid = await verifyPassword(password, user?.credential?.passwordHash ?? dummyHash);
      if (!user?.credential || !valid)
        throw new AppError(401, 'LOGIN_FAILED', MESSAGES.loginFailed);
      const token = randomBytes(32).toString('hex');
      const csrfToken = randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + settings.sessionHours * 3600000);
      await db.$transaction(async (tx) => {
        if (request.sessionHash)
          await tx.session.deleteMany({ where: { tokenHash: request.sessionHash } });
        await tx.session.deleteMany({ where: { userId: user.id, expiresAt: { lt: new Date() } } });
        await tx.session.create({
          data: { tokenHash: digest(token), csrfToken, userId: user.id, expiresAt },
        });
      });
      reply.setCookie(sessionCookie, token, {
        httpOnly: true,
        secure: settings.secureCookies,
        sameSite: 'lax',
        path: '/api/v1',
        expires: expiresAt,
      });
      reply.header('Cache-Control', 'no-store');
      return { data: { user: currentUser(user), csrfToken } };
    },
  );
  app.get('/api/v1/auth/me', async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    return { data: { user: requireActor(request), csrfToken: request.csrfToken } };
  });
  app.post('/api/v1/auth/logout', async (request, reply) => {
    requireActor(request);
    await db.session.deleteMany({ where: { tokenHash: request.sessionHash! } });
    reply.clearCookie(sessionCookie, { path: '/api/v1' });
    return { data: { signedOut: true } };
  });
}
