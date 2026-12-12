export type Vector2 = Readonly<{ x: number; y: number }>;

export type Direction = 'north' | 'east' | 'south' | 'west';

export type ResidentId = string;
export type AccountId = string;
export type AppearanceId = string;

/** Display-safe identity data. Credential values and vault keys are never part of this type. */
export interface ResidentDisplayData {
  readonly id: ResidentId;
  readonly accountId: AccountId;
  readonly serviceName: string;
  readonly accountLabel: string;
  readonly appearanceId: AppearanceId;
  readonly position: Vector2;
  readonly direction: Direction;
  readonly familyId?: string;
}
