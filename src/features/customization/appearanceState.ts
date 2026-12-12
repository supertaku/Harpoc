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

/** Choose a confirmed user appearance before a provider-specific fixture default. */
export function selectResidentAppearance(
  confirmedAppearances: ReadonlyMap<ResidentId, Appearance>,
  fixtureDefaults: ReadonlyMap<ResidentId, Appearance>,
  residentId: ResidentId,
  fallback: Appearance,
): Appearance {
  return confirmedAppearances.get(residentId) ?? fixtureDefaults.get(residentId) ?? fallback;
}

/** Reset an uncommitted draft to the selected provider's baseline. */
export function resetAppearanceDraft(
  current: Appearance,
  baseline: Appearance,
): Appearance {
  return { ...baseline, id: current.id };
}
