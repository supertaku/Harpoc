import type { Appearance } from '../../contracts/appearance';
import type { ResidentId, Vector2 } from '../../contracts/world';

/** The UI thread may still have hit targets from a previous scene. */
export function styleTarget(
  selected: ResidentId | null,
  scene: readonly { id: ResidentId }[],
  targets: readonly { id: ResidentId; position: Vector2 }[],
  center: Vector2,
): ResidentId | null {
  const present = new Set(scene.map(resident => resident.id));
  if (selected && present.has(selected)) return selected;
  let id = scene[0]?.id ?? null;
  let closest = Infinity;
  for (const target of targets) {
    if (!present.has(target.id)) continue;
    const distance = Math.hypot(target.position.x - center.x, target.position.y - center.y);
    if (distance < closest) {
      id = target.id;
      closest = distance;
    }
  }
  return id;
}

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
