import { resolve } from 'node:path';
import type { ApplicationSettings } from './application/register.js';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';

export interface ApiConfig {
  host: string;
  port: number;
  logLevel: 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace' | 'silent';
  databaseUrl?: string;
  application: ApplicationSettings;
}

export function loadEnvironment(): void {
  config({ path: fileURLToPath(new URL('../../../.env', import.meta.url)), quiet: true });
}

export function readConfig(env: NodeJS.ProcessEnv = process.env): ApiConfig {
  const port = Number(env.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer from 1 to 65535.');
  }
  const logLevel = env.LOG_LEVEL ?? 'info';
  if (!['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'].includes(logLevel)) {
    throw new Error('LOG_LEVEL is invalid.');
  }
  if (
    env.NODE_ENV === 'production' &&
    (!env.APP_ORIGIN || !env.APP_ORIGIN.startsWith('https://'))
  ) {
    throw new Error('Production requires an HTTPS APP_ORIGIN.');
  }
  if (env.APP_ORIGIN) {
    const origin = new URL(env.APP_ORIGIN);
    if (origin.origin !== env.APP_ORIGIN)
      throw new Error('APP_ORIGIN must be an origin without a path.');
  }
  const databaseUrl = env.DATABASE_URL?.trim();
  return {
    application: {
      secureCookies: env.NODE_ENV === 'production',
      appOrigin: env.APP_ORIGIN || 'http://127.0.0.1:5173',
      sessionHours: 12,
      timeZone: 'Asia/Kolkata',
      imageRoot: resolve(
        fileURLToPath(new URL('../../../', import.meta.url)),
        env.IMAGE_DIRECTORY || '.local/uploads',
      ),
      visitBindingApproved: true,
    },
    host: env.HOST || '127.0.0.1',
    port,
    logLevel: logLevel as ApiConfig['logLevel'],
    ...(databaseUrl ? { databaseUrl } : {}),
  };
}
