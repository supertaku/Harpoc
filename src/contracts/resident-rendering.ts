import type { Appearance } from './appearance';
import type { AppearanceId, ResidentId, Vector2 } from './world';

/** Display-only treatment requested by the active community interaction. */
export type ResidentInteractionEffect = 'focused';

/** The renderer's small, non-sensitive view of a resident. */
export interface ResidentRenderData {
  readonly id: ResidentId;
  readonly appearanceId: AppearanceId;
  readonly appearance: Appearance;
  readonly position: Vector2;
  readonly badgeLabel: string;
  readonly interactionEffect?: ResidentInteractionEffect;
}
