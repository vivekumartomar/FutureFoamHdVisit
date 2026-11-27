import type { Prisma, User } from '../generated/prisma/client.js';
import type { CurrentUser, StoreDto, UserDto, VisitDto, ProductCode } from '@hd-visit/shared';
export function storeVisibility(actor: CurrentUser): Prisma.StoreWhereInput {
  if (actor.userLevel === 'A') return {};
  return {
    OR: [
      { representatives: { none: {} } },
      ...(actor.userLevel === 'SR'
        ? [{ representatives: { some: { representativeId: actor.id } } }]
        : [
            { createdById: actor.id },
            {
              representatives: {
                some: { representative: { managers: { some: { managerId: actor.id } } } },
              },
            },
          ]),
    ],
  };
}
export function currentUser(user: User): CurrentUser {
  return { id: user.id, userId: user.userId, userName: user.userName, userLevel: user.userLevel };
}
export function userDto(user: Prisma.UserGetPayload<{ include: { reports: true } }>): UserDto {
  return {
    ...currentUser(user),
    country: user.country,
    representativeIds: user.reports.map((r) => r.representativeId),
  };
}
export function storeDto(
  store: Prisma.StoreGetPayload<{ include: { representatives: true } }>,
  actor: CurrentUser,
): StoreDto {
  return {
    id: store.id,
    storeNumber: store.storeNumber,
    address: store.address,
    city: store.city,
    stateCode: store.stateCode,
    ...(actor.userLevel === 'SM'
      ? {}
      : { representativeIds: store.representatives.map((r) => r.representativeId) }),
  };
}
export const visitInclude = {
  store: true,
  createdBy: true,
  stockItems: true,
  _count: { select: { images: true } },
} as const;
export function visitDto(
  visit: Prisma.VisitGetPayload<{ include: typeof visitInclude }>,
): VisitDto {
  return {
    id: visit.id,
    storeId: visit.storeId,
    visitDate: visit.visitDate.toISOString().slice(0, 10),
    store: {
      storeNumber: visit.store.storeNumber,
      city: visit.store.city,
      stateCode: visit.store.stateCode,
      address: visit.store.address,
    },
    salesRep: visit.createdBy.userName || visit.createdBy.userId,
    stockItems: visit.stockItems.map((item) => ({
      productCode: item.productCode as ProductCode,
      inStock: item.inStock,
      price: item.price.toFixed(2),
    })),
    installedProducts: {
      lifeProof: visit.lifeProof.toFixed(2),
      tempur: visit.tempur.toFixed(2),
      stepAhead: visit.stepAhead.toFixed(2),
    },
    sampleConditions: { deckBoards: visit.deckBoards, swingArm: visit.swingArm },
    comments: visit.comments,
    imageCount: visit._count.images,
  };
}
