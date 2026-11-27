import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { Prisma, PrismaClient } from '../generated/prisma/client.js';
import { STOCK_PRODUCTS, type CurrentUser } from '@hd-visit/shared';
import { AppError, invalid, notFound } from './errors.js';
import { object, storeInput, text, userInput, visitInput } from './validation.js';
import { storeDto, storeVisibility, userDto, visitDto, visitInclude } from './queries.js';
import { requireActor } from '../auth/sessions.js';

type Db = Prisma.TransactionClient;
export interface FeatureSettings {
  timeZone: string;
  /** Remains undefined until the explicit dependent-delete decision is supplied. */
  deletePolicy?: 'restrict' | 'cascade';
  visitBindingApproved: boolean;
}
export async function transaction<T>(db: PrismaClient, work: (tx: Db) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await db.$transaction(work, { isolationLevel: 'Serializable' });
    } catch (error) {
      if (attempt < 2 && objectCode(error) === 'P2034') continue;
      throw error;
    }
  }
}
export function objectCode(error: unknown): string | undefined {
  return typeof error === 'object' && error !== null && 'code' in error
    ? String(error.code)
    : undefined;
}
function admin(request: FastifyRequest): CurrentUser {
  const actor = requireActor(request);
  if (actor.userLevel !== 'A') throw new AppError(403, 'FORBIDDEN', 'Access denied.');
  return actor;
}
function parameter(request: FastifyRequest, key: string): string {
  return text(object(request.params)[key], key, 36);
}
function search(request: FastifyRequest): string {
  const value = object(request.query).search;
  return value === undefined ? '' : text(value, 'search', 255, false);
}
export async function visibleStore(tx: Db, id: string, actor: CurrentUser) {
  const row = await tx.store.findFirst({
    where: { AND: [{ id }, storeVisibility(actor)] },
    include: { representatives: true },
  });
  if (!row) notFound();
  return row;
}
export async function visibleVisit(tx: Db, id: string, actor: CurrentUser) {
  const row = await tx.visit.findFirst({
    where: { id, store: storeVisibility(actor) },
    include: visitInclude,
  });
  if (!row) notFound();
  return row;
}
async function ensureReps(tx: Db, values: string[]): Promise<void> {
  if (
    values.length &&
    (await tx.user.count({ where: { id: { in: values }, userLevel: 'SR' } })) !== values.length
  )
    invalid('representativeIds');
}
function deletionEnabled(settings: FeatureSettings) {
  if (!settings.deletePolicy)
    throw new AppError(409, 'POLICY_PENDING', 'Deletion is currently unavailable.');
}
export function registerFeatureRoutes(
  app: FastifyInstance,
  db: PrismaClient,
  settings: FeatureSettings,
) {
  app.get('/api/v1/lookups/store-representatives', async (request) => {
    requireActor(request);
    const query = object(request.query);
    const page = Number(query.page ?? 1),
      pageSize = Number(query.pageSize ?? 10);
    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(pageSize) ||
      pageSize < 1 ||
      pageSize > 100
    )
      invalid('page');
    const [users, total] = await db.$transaction([
      db.user.findMany({
        where: { userLevel: 'SR' },
        orderBy: { userIdNormalized: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.user.count({ where: { userLevel: 'SR' } }),
    ]);
    return {
      data: users.map((u) => ({ id: u.id, label: u.userName || u.userId })),
      meta: { page, pageSize, total },
    };
  });
  app.get('/api/v1/lookups/reporting-representatives', async (request) => {
    admin(request);
    return {
      data: (
        await db.user.findMany({ where: { userLevel: 'SR' }, orderBy: { userIdNormalized: 'asc' } })
      ).map((u) => ({ id: u.id, label: u.userName || u.userId })),
    };
  });
  app.get('/api/v1/users', async (request) => {
    admin(request);
    return {
      data: (
        await db.user.findMany({ include: { reports: true }, orderBy: { userIdNormalized: 'asc' } })
      ).map(userDto),
    };
  });
  app.get('/api/v1/users/:id', async (request) => {
    admin(request);
    const row = await db.user.findUnique({
      where: { id: parameter(request, 'id') },
      include: { reports: true },
    });
    if (!row) notFound();
    return { data: userDto(row) };
  });
  app.post('/api/v1/users', async (request, reply) => {
    admin(request);
    const input = userInput(object(request.body));
    const data = await transaction(db, async (tx) => {
      await ensureReps(tx, input.representativeIds);
      const { representativeIds, ...values } = input;
      return tx.user.create({
        data: {
          ...values,
          reports: { create: representativeIds.map((representativeId) => ({ representativeId })) },
        },
        include: { reports: true },
      });
    });
    return reply.code(201).send({ data: userDto(data) });
  });
  app.patch('/api/v1/users/:id', async (request) => {
    admin(request);
    const id = parameter(request, 'id'),
      body = object(request.body);
    const row = await transaction(db, async (tx) => {
      const existing = await tx.user.findUnique({
        where: { id },
        include: { reports: true, _count: { select: { managers: true, storeAssignments: true } } },
      });
      if (!existing) notFound();
      const original = userDto(existing);
      const input = userInput({
        userId: original.userId,
        userName: original.userName,
        userLevel: original.userLevel,
        country: original.country,
        representativeIds: original.representativeIds,
        ...body,
      });
      const roleChanged = input.userLevel !== existing.userLevel;
      if (
        roleChanged &&
        (existing.reports.length || existing._count.managers || existing._count.storeAssignments)
      )
        throw new AppError(
          409,
          'DEPENDENCIES',
          'Remove reporting and store assignments before changing this user’s level.',
        );
      if (
        roleChanged &&
        existing.userLevel === 'A' &&
        (await tx.user.count({ where: { userLevel: 'A' } })) <= 1
      )
        throw new AppError(409, 'LAST_ADMIN', 'The last Administrator cannot be removed.');
      await ensureReps(tx, input.representativeIds);
      const { representativeIds, ...values } = input;
      await tx.managerRepresentative.deleteMany({ where: { managerId: id } });
      const updated = await tx.user.update({
        where: { id },
        data: {
          ...values,
          reports: { create: representativeIds.map((representativeId) => ({ representativeId })) },
        },
        include: { reports: true },
      });
      if (roleChanged || input.userId !== existing.userId)
        await tx.session.deleteMany({ where: { userId: id } });
      return updated;
    });
    return { data: userDto(row) };
  });
  app.delete('/api/v1/users/:id', async (request) => {
    const actor = admin(request),
      id = parameter(request, 'id');
    deletionEnabled(settings);
    await transaction(db, async (tx) => {
      if (id === actor.id)
        throw new AppError(409, 'SELF_DELETE', 'You cannot delete your own account.');
      const row = await tx.user.findUnique({
        where: { id },
        include: {
          _count: {
            select: {
              reports: true,
              managers: true,
              storeAssignments: true,
              storesCreated: true,
              visitsCreated: true,
              imagesUploaded: true,
            },
          },
        },
      });
      if (!row) notFound();
      if (row.userLevel === 'A' && (await tx.user.count({ where: { userLevel: 'A' } })) <= 1)
        throw new AppError(409, 'LAST_ADMIN', 'The last Administrator cannot be removed.');
      if (Object.values(row._count).some(Boolean))
        throw new AppError(
          409,
          'DEPENDENCIES',
          'This user has assignments or historical records and cannot be deleted.',
        );
      await tx.session.deleteMany({ where: { userId: id } });
      await tx.credential.deleteMany({ where: { userId: id } });
      await tx.user.delete({ where: { id } });
    });
    return { data: { id, deleted: true } };
  });
  app.get('/api/v1/stores', async (request) => {
    const actor = requireActor(request),
      term = search(request);
    const where: Prisma.StoreWhereInput = {
      AND: [
        storeVisibility(actor),
        ...(term
          ? [
              {
                OR: [
                  { storeNumber: { contains: term } },
                  { city: { contains: term } },
                  { stateCode: { contains: term } },
                  { address: { contains: term } },
                ],
              },
            ]
          : []),
      ],
    };
    return {
      data: (
        await db.store.findMany({
          where,
          include: { representatives: true },
          orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        })
      ).map((s) => storeDto(s, actor)),
    };
  });
  app.post('/api/v1/stores', async (request, reply) => {
    const actor = requireActor(request),
      input = storeInput(object(request.body));
    const row = await transaction(db, async (tx) => {
      await ensureReps(tx, input.representativeIds);
      const { representativeIds, ...values } = input;
      return tx.store.create({
        data: {
          ...values,
          createdById: actor.id,
          representatives: {
            create: representativeIds.map((representativeId) => ({ representativeId })),
          },
        },
        include: { representatives: true },
      });
    });
    return reply.code(201).send({ data: storeDto(row, actor) });
  });
  app.get('/api/v1/stores/:id', async (request) => {
    const actor = requireActor(request);
    return { data: storeDto(await visibleStore(db, parameter(request, 'id'), actor), actor) };
  });
  app.patch('/api/v1/stores/:id', async (request) => {
    const actor = requireActor(request),
      id = parameter(request, 'id'),
      body = object(request.body);
    if (actor.userLevel === 'SM' && 'representativeIds' in body)
      throw new AppError(
        403,
        'ASSIGNMENT_FORBIDDEN',
        'Sales Managers cannot change assignments while editing a store.',
      );
    const row = await transaction(db, async (tx) => {
      const old = await visibleStore(tx, id, actor);
      const input = storeInput({
        storeNumber: old.storeNumber,
        address: old.address,
        city: old.city,
        stateCode: old.stateCode,
        representativeIds: old.representatives.map((r) => r.representativeId),
        ...body,
      });
      await ensureReps(tx, input.representativeIds);
      const { representativeIds, ...values } = input;
      if ('representativeIds' in body) {
        await tx.storeRepresentative.deleteMany({ where: { storeId: id } });
      }
      return tx.store.update({
        where: { id },
        data: {
          ...values,
          ...('representativeIds' in body
            ? {
                representatives: {
                  create: representativeIds.map((representativeId) => ({ representativeId })),
                },
              }
            : {}),
        },
        include: { representatives: true },
      });
    });
    return { data: storeDto(row, actor) };
  });
  app.delete('/api/v1/stores/:id', async (request) => {
    const actor = requireActor(request),
      id = parameter(request, 'id');
    deletionEnabled(settings);
    await transaction(db, async (tx) => {
      await visibleStore(tx, id, actor);
      const count = await tx.visit.count({ where: { storeId: id } });
      if (count)
        throw new AppError(409, 'DEPENDENCIES', 'This store has visits and cannot be deleted.');
      await tx.storeRepresentative.deleteMany({ where: { storeId: id } });
      await tx.store.delete({ where: { id } });
    });
    return { data: { id, deleted: true } };
  });
  async function listVisits(request: FastifyRequest, storeId?: string) {
    const actor = requireActor(request),
      term = search(request);
    if (storeId) await visibleStore(db, storeId, actor);
    const storeWhere: Prisma.StoreWhereInput = {
      AND: [
        storeVisibility(actor),
        ...(term
          ? [
              {
                OR: [
                  { city: { contains: term } },
                  { stateCode: { contains: term } },
                  { address: { contains: term } },
                ],
              },
            ]
          : []),
      ],
    };
    const rows = await db.visit.findMany({
      where: { ...(storeId ? { storeId } : {}), store: storeWhere },
      include: visitInclude,
      orderBy: [{ visitDate: 'desc' }, { id: 'asc' }],
    });
    return { data: rows.map(visitDto) };
  }
  app.get('/api/v1/visits', async (request) => listVisits(request));
  app.get('/api/v1/stores/:id/visits', async (request) =>
    listVisits(request, parameter(request, 'id')),
  );
  app.get('/api/v1/visits/:id', async (request) => ({
    data: visitDto(await visibleVisit(db, parameter(request, 'id'), requireActor(request))),
  }));
  app.post('/api/v1/visits', async (request, reply) => {
    const actor = requireActor(request),
      body = object(request.body);
    if (!settings.visitBindingApproved)
      throw new AppError(409, 'POLICY_PENDING', 'Creating visits is currently unavailable.');
    const storeId = text(body.storeId, 'storeId', 36),
      input = visitInput(body, settings.timeZone, actor.userLevel);
    const row = await transaction(db, async (tx) => {
      await visibleStore(tx, storeId, actor);
      const { stockItems, ...values } = input;
      return tx.visit.create({
        data: { ...values, storeId, createdById: actor.id, stockItems: { create: stockItems } },
        include: visitInclude,
      });
    });
    return reply.code(201).send({ data: visitDto(row) });
  });
  app.patch('/api/v1/visits/:id', async (request) => {
    const actor = requireActor(request),
      id = parameter(request, 'id'),
      body = object(request.body);
    const row = await transaction(db, async (tx) => {
      const existing = await visibleVisit(tx, id, actor);
      if ('storeId' in body)
        throw new AppError(400, 'IMMUTABLE_STORE', 'A visit cannot be moved to another store.');
      const old = visitDto(existing);
      if (
        'stockItems' in body &&
        (!Array.isArray(body.stockItems) || body.stockItems.length !== STOCK_PRODUCTS.length)
      )
        invalid('stockItems');
      const input = visitInput(
        {
          visitDate: old.visitDate,
          stockItems: old.stockItems,
          comments: old.comments,
          ...body,
          installedProducts: {
            ...old.installedProducts,
            ...(body.installedProducts !== undefined ? object(body.installedProducts) : {}),
          },
          sampleConditions: {
            ...old.sampleConditions,
            ...(body.sampleConditions !== undefined ? object(body.sampleConditions) : {}),
          },
        },
        settings.timeZone,
        actor.userLevel,
      );
      const { stockItems, ...values } = input;
      await tx.visitStockItem.deleteMany({ where: { visitId: id } });
      return tx.visit.update({
        where: { id },
        data: { ...values, stockItems: { create: stockItems } },
        include: visitInclude,
      });
    });
    return { data: visitDto(row) };
  });
  app.delete('/api/v1/visits/:id', async (request) => {
    const actor = requireActor(request),
      id = parameter(request, 'id');
    deletionEnabled(settings);
    await transaction(db, async (tx) => {
      await visibleVisit(tx, id, actor);
      if (await tx.visitImage.count({ where: { visitId: id } }))
        throw new AppError(409, 'DEPENDENCIES', 'This visit has images and cannot be deleted.');
      await tx.visitStockItem.deleteMany({ where: { visitId: id } });
      await tx.visit.delete({ where: { id } });
    });
    return { data: { id, deleted: true } };
  });
}
