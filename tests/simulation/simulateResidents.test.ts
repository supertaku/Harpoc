import { describe, expect, it } from '@jest/globals';
import type { Vector2 } from '../../src/contracts/world';
import { createResidentSimulationContext, createResidentSimulationState, relocateResident, simulateResidents } from '../../src/engine/simulation/simulateResidents';
import type { ResidentBehaviorProfile, ResidentSimulationInput, ResidentSimulationState } from '../../src/engine/simulation/types';
import type { NavigationGrid } from '../../src/engine/pathfinding/navigationGrid';

function navigationGrid(columns: number, rows: number, blocked = Array(columns * rows).fill(false)): NavigationGrid {
  return {
    columns,
    rows,
    tileSize: { x: 10, y: 10 },
    origin: { x: 0, y: 0 },
    blocked,
  };
}

function profile(
  walkingSpeedPixelsPerSecond = 10,
  minimumIdleMs = 0,
  maximumIdleMs = 0,
): ResidentBehaviorProfile {
  return { walkingSpeedPixelsPerSecond, minimumIdleMs, maximumIdleMs };
}

function residentInput(id: string, position: Vector2, behaviorProfile = profile()): ResidentSimulationInput {
  return { id, position, direction: 'north', behaviorProfile };
}

describe('resident simulation', () => {
  it('produces identical state from the same seed and elapsed-time sequence', () => {
    const context = createResidentSimulationContext(navigationGrid(8, 8));
    const inputs = [
      residentInput('fictional-resident-1', { x: 15, y: 15 }, profile(12, 0, 100)),
      residentInput('fictional-resident-2', { x: 25, y: 25 }, profile(18, 0, 100)),
    ];
    const firstStart = createResidentSimulationState(context, inputs, 2026);
    const secondStart = createResidentSimulationState(context, inputs, 2026);

    const first = [40, 100, 75].reduce(
      (state, elapsedMs) => simulateResidents(context, state, elapsedMs),
      firstStart,
    );
    const second = [40, 100, 75].reduce(
      (state, elapsedMs) => simulateResidents(context, state, elapsedMs),
      secondStart,
    );

    expect(first).toEqual(second);
  });

  it('transitions from idle to walking and moves according to elapsed time and direction', () => {
    const context = createResidentSimulationContext(navigationGrid(2, 1));
    const input = residentInput('fictional-resident-3', { x: 5, y: 5 }, profile(100));
    const state = createResidentSimulationState(context, [input], 5);

    expect(state.residents[0]?.behavior).toEqual({ kind: 'idle', remainingMs: 0 });

    const next = simulateResidents(context, state, 50);
    const resident = next.residents[0];

    expect(resident?.behavior.kind).toBe('walking');
    expect(resident?.position).toEqual({ x: 10, y: 5 });
    expect(resident?.direction).toBe('east');
  });

  it('returns to idle when a resident reaches the end of a path', () => {
    const context = createResidentSimulationContext(navigationGrid(2, 1));
    const input = residentInput('fictional-resident-4', { x: 5, y: 5 }, profile(100));
    const state = createResidentSimulationState(context, [input], 5);

    const next = simulateResidents(context, state, 100);

    expect(next.residents[0]?.position).toEqual({ x: 15, y: 5 });
    expect(next.residents[0]?.behavior.kind).toBe('idle');
  });

  it('does not advance without finite positive elapsed simulation time', () => {
    const context = createResidentSimulationContext(navigationGrid(2, 1));
    const state = createResidentSimulationState(
      context,
      [residentInput('fictional-resident-5', { x: 5, y: 5 })],
      17,
    );

    expect(simulateResidents(context, state, 0)).toBe(state);
    expect(simulateResidents(context, state, Number.NaN)).toBe(state);
    expect(simulateResidents(context, state, Number.POSITIVE_INFINITY)).toBe(state);
  });

  it('replans around a waypoint that becomes blocked before entering it', () => {
    const blocked = Array(9).fill(false);
    blocked[4] = true;
    const context = createResidentSimulationContext(navigationGrid(3, 3, blocked));
    const movingState: ResidentSimulationState = {
      randomState: 11,
      residents: [
        {
          id: 'fictional-resident-6',
          position: { x: 5, y: 15 },
          direction: 'east',
          behaviorProfile: profile(100),
          behavior: {
            kind: 'walking',
            destination: { x: 25, y: 15 },
            path: [{ x: 15, y: 15 }, { x: 25, y: 15 }],
            waypointIndex: 0,
          },
        },
      ],
    };

    const next = simulateResidents(context, movingState, 100);
    const resident = next.residents[0];

    expect(resident?.behavior.kind).toBe('walking');
    if (!resident || resident.behavior.kind !== 'walking') throw new Error('Expected a replanned walking resident.');
    expect(resident.behavior.path).toEqual([
      { x: 5, y: 5 },
      { x: 15, y: 5 },
      { x: 25, y: 5 },
      { x: 25, y: 15 },
    ]);
    expect(resident.position).toEqual({ x: 5, y: 5 });
    expect(context.navigationGrid.blocked[4]).toBe(true);
  });

  it('caps elapsed-time catch-up at 100 ms', () => {
    const context = createResidentSimulationContext(navigationGrid(4, 1));
    const state: ResidentSimulationState = {
      randomState: 23,
      residents: [
        {
          id: 'fictional-resident-7',
          position: { x: 5, y: 5 },
          direction: 'east',
          behaviorProfile: profile(10),
          behavior: {
            kind: 'walking',
            destination: { x: 35, y: 5 },
            path: [{ x: 15, y: 5 }, { x: 25, y: 5 }, { x: 35, y: 5 }],
            waypointIndex: 0,
          },
        },
      ],
    };

    expect(simulateResidents(context, state, 10_000)).toEqual(
      simulateResidents(context, state, 100),
    );
    expect(simulateResidents(context, state, 100).residents[0]?.position).toEqual({ x: 6, y: 5 });
  });

  it('caps route searches at four per simulation step', () => {
    const context = createResidentSimulationContext(navigationGrid(2, 1));
    const inputs = Array.from({ length: 6 }, (_, index) =>
      residentInput(`fictional-resident-${index + 8}`, { x: 5, y: 5 }, profile(1)),
    );
    const state = createResidentSimulationState(context, inputs, 12);

    const next = simulateResidents(context, state, 100);
    const walkingCount = next.residents.filter((resident) => resident.behavior.kind === 'walking').length;

    expect(walkingCount).toBe(4);
    expect(next.residents.slice(4).every((resident) => resident.behavior.kind === 'idle')).toBe(true);
  });

  it('preserves waypoint progress when the route-search budget is exhausted', () => {
    const blocked = Array(9).fill(false);
    blocked[1] = true;
    const context = createResidentSimulationContext(navigationGrid(3, 3, blocked));
    const earlyResidents = Array.from({ length: 4 }, (_, index) => ({
      id: `fictional-budget-resident-${index + 1}`,
      position: { x: 25, y: 25 },
      direction: 'south' as const,
      behaviorProfile: profile(1),
      behavior: { kind: 'idle' as const, remainingMs: 0 },
    }));
    const state: ResidentSimulationState = {
      randomState: 0,
      residents: [
        ...earlyResidents,
        {
          id: 'fictional-blocked-route-resident',
          position: { x: 5, y: 15 },
          direction: 'south',
          behaviorProfile: profile(1000),
          behavior: {
            kind: 'walking',
            destination: { x: 25, y: 5 },
            path: [{ x: 5, y: 5 }, { x: 15, y: 5 }, { x: 25, y: 5 }],
            waypointIndex: 0,
          },
        },
      ],
    };

    const next = simulateResidents(context, state, 100);

    expect(next.residents.slice(0, 4).every((resident) => resident.behavior.kind === 'walking')).toBe(true);
    expect(next.residents[4]?.position).toEqual({ x: 5, y: 5 });
    expect(next.residents[4]?.direction).toBe('north');
    expect(next.residents[4]?.behavior).toMatchObject({ kind: 'walking', waypointIndex: 1 });
  });

  it('relocates the existing Resident, clears its route, and preserves simulation identity', () => {
    const movedResident: ResidentSimulationState['residents'][number] = {
      id: 'fictional-resident-moving',
      position: { x: 5, y: 5 },
      direction: 'west',
      behaviorProfile: profile(24, 300, 900),
      behavior: {
        kind: 'walking',
        destination: { x: 25, y: 5 },
        path: [{ x: 15, y: 5 }, { x: 25, y: 5 }],
        waypointIndex: 1,
      },
    };
    const otherResident: ResidentSimulationState['residents'][number] = {
      id: 'fictional-resident-unchanged',
      position: { x: 15, y: 15 },
      direction: 'north',
      behaviorProfile: profile(18, 200, 700),
      behavior: { kind: 'idle', remainingMs: 450 },
    };
    const state: ResidentSimulationState = {
      randomState: 87,
      residents: [movedResident, otherResident],
    };
    const destination = { x: 35, y: 25 };

    const relocated = relocateResident(state, movedResident.id, destination);

    expect(relocated).not.toBe(state);
    expect(relocated.randomState).toBe(state.randomState);
    expect(relocated.residents).not.toBe(state.residents);
    expect(relocated.residents[0]).toEqual({
      ...movedResident,
      position: destination,
      behavior: { kind: 'idle', remainingMs: 300 },
    });
    expect(relocated.residents[0]?.id).toBe(movedResident.id);
    expect(relocated.residents[0]?.direction).toBe('west');
    expect(relocated.residents[0]?.behaviorProfile).toBe(movedResident.behaviorProfile);
    expect(relocated.residents[1]).toBe(otherResident);
    expect(state.residents[0]).toBe(movedResident);
  });

  it('returns the same state when relocating an absent Resident', () => {
    const context = createResidentSimulationContext(navigationGrid(2, 2));
    const state = createResidentSimulationState(
      context,
      [residentInput('fictional-resident-present', { x: 5, y: 5 })],
      37,
    );

    expect(relocateResident(state, 'fictional-resident-absent', { x: 15, y: 15 })).toBe(state);
  });
});
