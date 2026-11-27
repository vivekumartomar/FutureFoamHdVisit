import { resolve, sep } from 'node:path';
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

export function readDatabaseUrl(env: NodeJS.ProcessEnv = process.env): string | undefined {
  return env.DATABASE_URL?.trim() || undefined;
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
  if (
    env.NODE_ENV === 'production' &&
    (env.IMAGE_STORAGE_DRIVER !== 'local' || !env.IMAGE_DIRECTORY)
  )
    throw new Error(
      'Production image storage must be explicitly configured after the provider decision.',
    );
  if (env.APP_ORIGIN) {
    const origin = new URL(env.APP_ORIGIN);
    if (origin.origin !== env.APP_ORIGIN)
      throw new Error('APP_ORIGIN must be an origin without a path.');
  }
  const repositoryRoot = fileURLToPath(new URL('../../../', import.meta.url));
  const imageRoot = resolve(repositoryRoot, env.IMAGE_DIRECTORY || '.local/uploads');
  const webRoot = resolve(repositoryRoot, 'apps/web');
  if (
    imageRoot.toLowerCase() === webRoot.toLowerCase() ||
    imageRoot.toLowerCase().startsWith((webRoot + sep).toLowerCase())
  )
    throw new Error('Images must be stored outside the web application directory.');
  const databaseUrl = readDatabaseUrl(env);
  return {
    application: {
      secureCookies: env.NODE_ENV === 'production',
      appOrigin: env.APP_ORIGIN || 'http://127.0.0.1:5173',
      sessionHours: 12,
      timeZone: 'Asia/Kolkata',
      imageRoot,
      visitBindingApproved: true,
    },
    host: env.HOST || '127.0.0.1',
    port,
    logLevel: logLevel as ApiConfig['logLevel'],
    ...(databaseUrl ? { databaseUrl } : {}),
  };
}
