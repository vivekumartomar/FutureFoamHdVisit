import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { loadEnvironment, readConfig } from '../apps/api/src/config.js';
import { createDatabaseConnection } from '../apps/api/src/database.js';
import { hashPassword } from '../apps/api/src/auth/password.js';
import { buildApp } from '../apps/api/src/app.js';
import { STOCK_PRODUCTS } from '@hd-visit/shared';

export const testPassword = 'Test-only password 47!';
/** Defaults to a disposable schema. Existing-schema mode requires zero users and removes only its own fixture IDs. */
export async function createTestApplication(appOrigin = 'http://127.0.0.1:5173') {
  loadEnvironment();
  const config = readConfig();
  const configuredTestUrl = process.env.HD_VISIT_TEST_DATABASE_URL;
  const connectionUrl = configuredTestUrl || config.databaseUrl;
  if (!connectionUrl)
    throw new Error('A configured MySQL connection is required for integration tests.');
  const reuse = Boolean(configuredTestUrl) || process.env.HD_VISIT_TEST_USE_APP_DATABASE === '1';
  if (reuse && process.env.NODE_ENV === 'production')
    throw new Error('Application-database tests are forbidden in production.');
  const prefix = `test-${randomUUID().slice(0, 8)}-`;
  const users = {
    admin: randomUUID(),
    manager: randomUUID(),
    rep: randomUUID(),
    other: randomUUID(),
  };
  const loginIds = {
    admin: prefix + 'admin',
    manager: prefix + 'manager',
    rep: prefix + 'rep',
    other: prefix + 'other',
  };
  let seeded = false;
  const databaseName = `hd_visit_test_${randomUUID().replaceAll('-', '')}`;
  if (!/^hd_visit_test_[a-f0-9]{32}$/.test(databaseName))
    throw new Error('Invalid test schema name.');
  const parent = createDatabaseConnection(connectionUrl),
    root = parent.client!;
  let created = false;
  let stage = 'database creation';
  const imageRoot = await mkdtemp(join(tmpdir(), 'hd-visit-images-'));
  const url = new URL(connectionUrl);
  if (!reuse) url.pathname = `/${databaseName}`;
  const connection = createDatabaseConnection(url.toString()),
    db = connection.client!;
  const app = buildApp({
    database: connection,
    settings: {
      ...config.application,
      secureCookies: false,
      appOrigin,
      imageRoot,
      deletePolicy: 'restrict',
      visitBindingApproved: true,
    },
  });
  async function close() {
    await app.close();
    if (reuse && seeded) {
      const owned = (
        await root.user.findMany({
          where: { OR: [{ id: { in: Object.values(users) } }, { userId: { startsWith: prefix } }] },
          select: { id: true },
        })
      ).map((u) => u.id);
      const stores = (
        await root.store.findMany({ where: { createdById: { in: owned } }, select: { id: true } })
      ).map((s) => s.id);
      const visits = (
        await root.visit.findMany({ where: { storeId: { in: stores } }, select: { id: true } })
      ).map((v) => v.id);
      await root.$transaction(async (tx) => {
        await tx.visitImage.deleteMany({ where: { visitId: { in: visits } } });
        await tx.visitStockItem.deleteMany({ where: { visitId: { in: visits } } });
        await tx.visit.deleteMany({ where: { id: { in: visits } } });
        await tx.storeRepresentative.deleteMany({ where: { storeId: { in: stores } } });
        await tx.store.deleteMany({ where: { id: { in: stores } } });
        await tx.managerRepresentative.deleteMany({
          where: { OR: [{ managerId: { in: owned } }, { representativeId: { in: owned } }] },
        });
        await tx.session.deleteMany({ where: { userId: { in: owned } } });
        await tx.credential.deleteMany({ where: { userId: { in: owned } } });
        await tx.user.deleteMany({ where: { id: { in: owned } } });
      });
    }
    if (created) await root.$executeRawUnsafe(`DROP DATABASE \`${databaseName}\``);
    await parent.disconnect();
    await rm(imageRoot, { recursive: true, force: true });
  }
  try {
    if (!reuse) {
      await root.$executeRawUnsafe(`CREATE DATABASE \`${databaseName}\``);
      created = true;
      stage = 'migration';
      const result = spawnSync(
        process.execPath,
        [resolve('node_modules/prisma/build/index.js'), 'migrate', 'deploy'],
        {
          cwd: process.cwd(),
          env: { ...process.env, DATABASE_URL: url.toString() },
          encoding: 'utf8',
        },
      );
      if (result.status !== 0)
        throw new Error(
          `Disposable schema migration failed (${result.status}; ${(result.stderr.match(/P[0-9]{4}/g) ?? []).join(',')}).`,
        );
    }
    stage = 'test data';
    if (reuse && (await db.user.count()))
      throw new Error(
        'Application database must contain zero users before test fixtures are created.',
      );
    await db.user.createMany({
      data: [
        {
          id: users.admin,
          userId: loginIds.admin,
          userIdNormalized: loginIds.admin,
          userName: 'Test Admin',
          userLevel: 'A',
          country: 'IN',
        },
        {
          id: users.manager,
          userId: loginIds.manager,
          userIdNormalized: loginIds.manager,
          userName: 'Test Manager',
          userLevel: 'SM',
          country: 'IN',
        },
        {
          id: users.rep,
          userId: loginIds.rep,
          userIdNormalized: loginIds.rep,
          userName: 'Test Rep',
          userLevel: 'SR',
          country: 'IN',
        },
        {
          id: users.other,
          userId: loginIds.other,
          userIdNormalized: loginIds.other,
          userName: 'Other Rep',
          userLevel: 'SR',
          country: 'IN',
        },
      ],
    });
    seeded = true;
    const passwordHash = await hashPassword(testPassword);
    await db.credential.createMany({
      data: Object.values(users).map((userId) => ({ userId, passwordHash })),
    });
    await db.managerRepresentative.create({
      data: { managerId: users.manager, representativeId: users.rep },
    });
    await db.stockProduct.createMany({
      skipDuplicates: true,
      data: STOCK_PRODUCTS.map((p, i) => ({ code: p.code, label: p.label, displayOrder: i + 1 })),
    });
    stage = 'server registration';
    await app.ready();
    return { app, db, users, loginIds, prefix, imageRoot, close };
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : 'none';
    const migrationInfo =
      error instanceof Error &&
      (error.message.startsWith('Disposable schema migration failed') ||
        error.message ===
          'Application database must contain zero users before test fixtures are created.')
        ? error.message
        : '';
    await close().catch(() => undefined);
    // eslint-disable-next-line preserve-caught-error -- Raw database errors may expose connection credentials.
    throw new Error(
      `MySQL test setup failed during ${stage} (code ${code}). ${migrationInfo} Credentials were not printed.`,
    );
  }
}
