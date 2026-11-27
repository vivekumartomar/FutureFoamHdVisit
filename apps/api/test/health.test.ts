import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../src/app.js';

const apps: ReturnType<typeof buildApp>[] = [];
afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
});

function createApp(...args: Parameters<typeof buildApp>) {
  const app = buildApp(...args);
  apps.push(app);
  return app;
}

describe('health boundaries', () => {
  it('serves liveness without a database or selected authentication provider', async () => {
    const response = await createApp().inject('/api/v1/health');
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
  });

  it('does not claim readiness without database configuration', async () => {
    const response = await createApp().inject('/api/v1/health/ready');
    expect(response.statusCode).toBe(503);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.json()).toEqual({
      status: 'unavailable',
      checks: { database: 'not_configured' },
    });
  });

  it('reports a successful connection and closes its pool on shutdown', async () => {
    const disconnect = vi.fn().mockResolvedValue(undefined);
    const app = createApp({ database: { ping: vi.fn().mockResolvedValue(undefined), disconnect } });
    const response = await app.inject('/api/v1/health/ready');
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok', checks: { database: 'up' } });
    await app.close();
    expect(disconnect).toHaveBeenCalledOnce();
  });

  it('reports database failure without exposing credentials or driver errors', async () => {
    const app = createApp({
      database: {
        ping: vi.fn().mockRejectedValue(new Error('mysql://private:secret@db/internal')),
        disconnect: vi.fn().mockResolvedValue(undefined),
      },
    });
    const response = await app.inject('/api/v1/health/ready');
    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({ status: 'unavailable', checks: { database: 'down' } });
    expect(response.body).not.toContain('secret');
  });

  it.each([
    '/api/v1/stores',
    '/api/v1/visits',
    '/api/v1/users',
    '/api/v1/auth/login',
    '/api/v1/visits/x/images',
  ])('does not expose an unauthenticated feature endpoint at %s', async (url) => {
    const app = createApp();
    for (const method of ['GET', 'POST', 'PATCH', 'DELETE'] as const) {
      expect((await app.inject({ method, url })).statusCode).toBe(404);
    }
  });
});
