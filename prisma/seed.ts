import { STOCK_PRODUCTS } from '@hd-visit/shared';
import { loadEnvironment, readDatabaseUrl } from '../apps/api/src/config.js';
import { createDatabaseConnection } from '../apps/api/src/database.js';
loadEnvironment();
const databaseUrl = readDatabaseUrl();
if (!databaseUrl) throw new Error('DATABASE_URL is required.');
const connection = createDatabaseConnection(databaseUrl);
try {
  await connection.client!.$transaction(
    STOCK_PRODUCTS.map((product, index) =>
      connection.client!.stockProduct.upsert({
        where: { code: product.code },
        create: { code: product.code, label: product.label, displayOrder: index + 1 },
        update: { label: product.label, displayOrder: index + 1 },
      }),
    ),
  );
  console.log(
    'The six FRS stock products are configured. No user accounts or credentials were seeded.',
  );
} catch {
  console.error('Product setup failed. Check the database migrations and local configuration.');
  process.exitCode = 1;
} finally {
  await connection.disconnect();
}
