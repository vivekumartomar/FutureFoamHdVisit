import type { Role } from '@hd-visit/shared';
export interface Actor {
  id: string;
  userLevel: Role;
}
export interface StoreAccess {
  createdById: string;
  representativeIds: readonly string[];
}
/** FRS §§7–8: representative creators do NOT gain a creator visibility exception. */
export function canAccessStore(
  actor: Actor,
  store: StoreAccess,
  reportingIds: readonly string[] = [],
): boolean {
  if (actor.userLevel === 'A' || store.representativeIds.length === 0) return true;
  if (actor.userLevel === 'SR') return store.representativeIds.includes(actor.id);
  return (
    store.createdById === actor.id ||
    store.representativeIds.some((id) => reportingIds.includes(id))
  );
}
