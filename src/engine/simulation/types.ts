import type { Activity, Visit, TownLife } from './townLife';
import type { Direction, ResidentId, Vector2 } from '../../contracts/world';
import type { NavigationGrid } from '../pathfinding/navigationGrid';
import type { Passage } from './doorway';

/** Tunable autonomous movement and pause durations for one resident. */
export interface ResidentBehaviorProfile {
  readonly walkingSpeedPixelsPerSecond: number;
  readonly minimumIdleMs: number;
  readonly maximumIdleMs: number;
}

export const DEFAULT_RESIDENT_BEHAVIOR_PROFILE: ResidentBehaviorProfile = {
  walkingSpeedPixelsPerSecond: 32,
  minimumIdleMs: 900,
  maximumIdleMs: 2400,
};

export interface ResidentSimulationInput {
  readonly id: ResidentId;
  readonly position: Vector2;
  readonly direction: Direction;
  readonly behaviorProfile?: ResidentBehaviorProfile;
}

export type ResidentBehavior =
  | {
      readonly kind: 'idle';
      readonly remainingMs: number;
      readonly activity?: Activity;
      readonly requested?: number;
      readonly meeting?: boolean;
      readonly seated?: boolean;
      readonly passage?: Passage;
    }
  | {
      readonly kind: 'walking';
      readonly visit?: Visit;
      readonly destination: Vector2;
      readonly path: readonly Vector2[];
      readonly waypointIndex: number;
    };

/** Simulation-only Resident data. It intentionally contains no Account or Appearance metadata. */
export interface SimulatedResident {
  readonly exchange?: {
    readonly start: number;
    readonly reply: boolean;
    readonly kind: 'wave' | 'chat' | 'dance' | 'delight';
  };
  readonly id: ResidentId;
  readonly position: Vector2;
  readonly direction: Direction;
  readonly behaviorProfile: ResidentBehaviorProfile;
  readonly behavior: ResidentBehavior;
}

/** Reusable, nonsecret navigation inputs built once for a simulation world. */
export interface ResidentSimulationContext {
  readonly doorCells?: ReadonlySet<number>;
  readonly life?: TownLife;
  readonly navigationGrid: NavigationGrid;
  /** Walkable tile centers in stable row-major order. */
  readonly walkableDestinations: readonly Vector2[];
}

/** Pure in-memory simulation snapshot; randomState makes replay deterministic. */
export interface ResidentSimulationState {
  readonly elapsed?: number;
  readonly randomState: number;
  readonly residents: readonly SimulatedResident[];
}
