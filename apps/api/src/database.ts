import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from './generated/prisma/client.js';

/** Lifecycle boundary used by health/readiness, with no domain tables or provider assumptions. */
export interface DatabaseConnection {
  client?: PrismaClient;
  ping(): Promise<void>;
  disconnect(): Promise<void>;
}

export function parseDatabaseUrl(value: string) {
  try {
    const url = new URL(value);
    const database = decodeURIComponent(url.pathname.slice(1));
    if (
      url.protocol !== 'mysql:' ||
      !url.hostname ||
      !url.username ||
      !database ||
      database.includes('/') ||
      url.search ||
      url.hash
    ) {
      throw new Error();
    }
    return {
      host: url.hostname,
      port: Number(url.port || 3306),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database,
    };
  } catch {
    // Never echo a connection string containing credentials.
    throw new Error(
      'DATABASE_URL must be a mysql:// URL with a user and database, without query parameters.',
    );
  }
}

export function createDatabaseConnection(databaseUrl: string): DatabaseConnection {
  const adapter = new PrismaMariaDb({
    ...parseDatabaseUrl(databaseUrl),
    timezone: 'Z',
    connectionLimit: 2,
    connectTimeout: 3000,
    acquireTimeout: 3000,
  });
  const client = new PrismaClient({ adapter });
  return {
    client,
    async ping() {
      await client.$queryRaw`SELECT 1`;
    },
    async disconnect() {
      await client.$disconnect();
    },
  };
}
