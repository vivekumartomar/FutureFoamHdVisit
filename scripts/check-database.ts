import { loadEnvironment, readDatabaseUrl } from '../apps/api/src/config.js';
import { createDatabaseConnection } from '../apps/api/src/database.js';

loadEnvironment();
try {
  const databaseUrl = readDatabaseUrl();
  if (!databaseUrl) {
    console.error('Database check blocked: set DATABASE_URL in the root .env.');
    process.exitCode = 1;
  } else {
    const database = createDatabaseConnection(databaseUrl);
    try {
      await database.ping();
      console.log('Database connection successful (Prisma SELECT 1).');
    } finally {
      await database.disconnect();
    }
  }
} catch {
  console.error('Database connection failed. Check the MySQL service and local configuration.');
  process.exitCode = 1;
}
