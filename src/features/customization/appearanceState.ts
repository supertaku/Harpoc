import type { Appearance } from '../../contracts/appearance';
import type { ResidentId } from '../../contracts/world';

/** Return an updated in-memory appearance map without mutating other entries. */
export function updateAppearanceForResident(
  current: ReadonlyMap<ResidentId, Appearance>,
  residentId: ResidentId,
  appearance: Appearance,
): ReadonlyMap<ResidentId, Appearance> {
  const next = new Map(current);
  next.set(residentId, appearance);
  return next;
}
