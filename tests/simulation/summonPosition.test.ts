import { describe, expect, it } from '@jest/globals';
import communityFixture from '../../assets/maps/community.json';
import type { ResidentId } from '../../src/contracts/world';
import type { WorldLayer, WorldMap, WorldObject, WorldObjectGeometry } from '../../src/contracts/world-map';
import { createNavigationGrid, type NavigationGrid } from '../../src/engine/pathfinding/navigationGrid';
import { createResidentSimulationContext, createResidentSimulationState } from '../../src/engine/simulation/simulateResidents';
import type { ResidentBehavior, ResidentSimulationInput } from '../../src/engine/simulation/types';
import {
  chooseSummonPosition,
  summonResidentToPlaza,
  type ResidentPositionSnapshot,
} from '../../src/engine/simulation/summonPosition';
import { loadTiledMap } from '../../src/engine/world/tiledMapLoader';

const targetResidentId: ResidentId = 'demo-resident-mail';

function mapWithPlaza(
  columns: number,
  rows: number,
  plazaGeometry: WorldObjectGeometry | null = {
    kind: 'rectangle',
    x: 10,
    y: 10,
    width: 20,
    height: 20,
  },
  additionalObjects: readonly WorldObject[] = [],
): WorldMap {
  const objects = plazaGeometry
    ? [plazaObject(plazaGeometry), ...additionalObjects]
    : [...additionalObjects];

  const layer: WorldLayer = {
    kind: 'object',
    id: 1,
    name: 'Zones and collision',
    order: 0,
    visible: true,
    objects,
  };

  return {
    id: 'summon-position-test-map',
    columns,
    rows,
    tileSize: { x: 10, y: 10 },
    bounds: { x: 0, y: 0, width: columns * 10, height: rows * 10 },
    layers: [layer],
  };
}

function plazaObject(geometry: WorldObjectGeometry): WorldObject {
  return {
    id: 1,
    name: 'Central plaza',
    className: 'zone',
    order: 0,
    geometry,
    properties: { zone: 'plaza', role: 'walkable', walkable: true },
  };
}

function worldObject(
  id: number,
  name: string,
  className: string,
  geometry: WorldObjectGeometry,
  properties: WorldObject['properties'] = {},
): WorldObject {
  return { id, name, className, order: id, geometry, properties };
}

function choose(
  map: WorldMap,
  residents: readonly ResidentPositionSnapshot[] = [],
  grid: NavigationGrid = createNavigationGrid(map),
) {
  return chooseSummonPosition(map, grid, targetResidentId, residents);
}

function cellIndexAt(grid: NavigationGrid, position: { readonly x: number; readonly y: number }): number {
  const column = Math.floor((position.x - grid.origin.x) / grid.tileSize.x);
  const row = Math.floor((position.y - grid.origin.y) / grid.tileSize.y);
  return row * grid.columns + column;
}

function simulationInput(id: string, position: { readonly x: number; readonly y: number }): ResidentSimulationInput {
  return { id, position, direction: 'south' };
}

describe('available plaza position selection', () => {
  it('derives an in-bounds walkable tile center from the loaded Central plaza rectangle', () => {
    const map = loadTiledMap(communityFixture);
    const grid = createNavigationGrid(map);
    const result = choose(map, [], grid);
    const plazaLayer = map.layers.find((layer) => layer.kind === 'object'
      && layer.objects.some((object) => object.name === 'Central plaza'));

    expect(plazaLayer?.kind).toBe('object');
    if (plazaLayer?.kind !== 'object') throw new Error('Expected the loaded map to contain an object layer for its plaza.');
    const plaza = plazaLayer.objects.find((object) => object.name === 'Central plaza');

    expect(plaza?.geometry.kind).toBe('rectangle');
    if (plaza?.geometry.kind !== 'rectangle') throw new Error('Expected Central plaza to be a rectangle.');
    expect(result).not.toBeNull();
    if (!result) throw new Error('Expected an available position in the loaded Central plaza.');

    const column = Math.floor((result.x - grid.origin.x) / grid.tileSize.x);
    const row = Math.floor((result.y - grid.origin.y) / grid.tileSize.y);
    const cell = cellIndexAt(grid, result);

    expect(result.x).toBe(grid.origin.x + column * grid.tileSize.x + grid.tileSize.x / 2);
    expect(result.y).toBe(grid.origin.y + row * grid.tileSize.y + grid.tileSize.y / 2);
    expect(result.x).toBeGreaterThanOrEqual(plaza.geometry.x);
    expect(result.x).toBeLessThan(plaza.geometry.x + plaza.geometry.width);
    expect(result.y).toBeGreaterThanOrEqual(plaza.geometry.y);
    expect(result.y).toBeLessThan(plaza.geometry.y + plaza.geometry.height);
    expect(result.x).toBeGreaterThanOrEqual(map.bounds.x);
    expect(result.x).toBeLessThan(map.bounds.x + map.bounds.width);
    expect(result.y).toBeGreaterThanOrEqual(map.bounds.y);
    expect(result.y).toBeLessThan(map.bounds.y + map.bounds.height);
    expect(grid.blocked[cell]).toBe(false);
  });

  it('skips blocked plaza cells from collision objects and non-walkable props', () => {
    const map = mapWithPlaza(4, 4, {
      kind: 'rectangle', x: 10, y: 10, width: 20, height: 20,
    }, [
      worldObject(2, 'collision cell', 'collision', {
        kind: 'rectangle', x: 10, y: 10, width: 10, height: 10,
      }),
      worldObject(3, 'plaza bench', 'prop', {
        kind: 'rectangle', x: 20, y: 10, width: 10, height: 10,
      }, { walkable: false }),
    ]);
    const grid = createNavigationGrid(map);

    expect(grid.blocked.slice(5, 7)).toEqual([true, true]);
    expect(choose(map)).toEqual({ x: 15, y: 25 });
  });

  it('skips positions occupied by another Resident while allowing the target Resident to reuse its tile', () => {
    const map = mapWithPlaza(4, 4);
    const targetPosition = { x: 15, y: 15 };

    expect(choose(map, [{ id: 'demo-resident-library', position: targetPosition }])).toEqual({ x: 25, y: 15 });
    expect(choose(map, [{ id: targetResidentId, position: targetPosition }])).toEqual(targetPosition);
  });

  it('prefers the closest tile to the plaza center and uses row-major order for equal distances', () => {
    const largerPlaza = mapWithPlaza(5, 5, {
      kind: 'rectangle', x: 10, y: 10, width: 30, height: 30,
    });
    const tiedPlaza = mapWithPlaza(4, 4, {
      kind: 'rectangle', x: 10, y: 10, width: 20, height: 20,
    });

    expect(choose(largerPlaza)).toEqual({ x: 25, y: 25 });
    expect(choose(tiedPlaza)).toEqual({ x: 15, y: 15 });
  });

  it('returns null when the plaza is missing or has invalid geometry', () => {
    expect(choose(mapWithPlaza(4, 4, null))).toBeNull();
    expect(choose(mapWithPlaza(4, 4, { kind: 'point', x: 10, y: 10 }))).toBeNull();
    expect(choose(mapWithPlaza(4, 4, {
      kind: 'rectangle', x: 10, y: 10, width: 0, height: 20,
    }))).toBeNull();
  });

  it('returns null when every plaza cell is occupied by another Resident', () => {
    const map = mapWithPlaza(4, 4);
    const occupiedResidents: readonly ResidentPositionSnapshot[] = [
      { id: 'demo-resident-library', position: { x: 15, y: 15 } },
      { id: 'demo-resident-workmail', position: { x: 25, y: 15 } },
      { id: 'demo-resident-games', position: { x: 15, y: 25 } },
      { id: 'demo-resident-other', position: { x: 25, y: 25 } },
    ];

    expect(choose(map, occupiedResidents)).toBeNull();
  });

  it('uses current simulation positions when a previously preferred tile becomes occupied', () => {
    const map = mapWithPlaza(4, 4);
    const context = createResidentSimulationContext(createNavigationGrid(map));
    const targetId = 'demo-resident-mail';
    const blockerId = 'demo-resident-library';
    const lastPublishedPositions: readonly ResidentPositionSnapshot[] = [
      { id: targetId, position: { x: 5, y: 5 } },
      { id: blockerId, position: { x: 5, y: 15 } },
    ];
    const state = createResidentSimulationState(context, [
      simulationInput(targetId, { x: 5, y: 5 }),
      simulationInput(blockerId, { x: 15, y: 15 }),
    ], 37);
    const preferredFromStaleSnapshot = chooseSummonPosition(
      map,
      context.navigationGrid,
      targetId,
      lastPublishedPositions,
    );

    expect(preferredFromStaleSnapshot).toEqual({ x: 15, y: 15 });

    const application = summonResidentToPlaza(map, context, state, targetId);

    expect(application.position).toEqual({ x: 25, y: 15 });
    expect(application.position).not.toEqual(preferredFromStaleSnapshot);
    expect(application.state.residents.find(({ id }) => id === blockerId)?.position)
      .toEqual({ x: 15, y: 15 });
    expect(application.state.residents.find(({ id }) => id === targetId)?.position)
      .toEqual(application.position);
  });

  it('reports the applied coordinate and relocates only the existing target while canceling its route', () => {
    const map = mapWithPlaza(4, 4);
    const context = createResidentSimulationContext(createNavigationGrid(map));
    const targetId = 'demo-resident-moving';
    const otherId = 'demo-resident-unchanged';
    const state = createResidentSimulationState(context, [
      simulationInput(targetId, { x: 5, y: 5 }),
      simulationInput(otherId, { x: 35, y: 35 }),
    ], 92);
    const targetBefore = state.residents.find(({ id }) => id === targetId);
    if (!targetBefore) throw new Error('Expected the simulation fixture to contain its target Resident.');
    const walkingRoute: ResidentBehavior = {
      kind: 'walking',
      destination: { x: 35, y: 5 },
      path: [{ x: 15, y: 5 }, { x: 25, y: 5 }, { x: 35, y: 5 }],
      waypointIndex: 1,
    };
    const stateWithRoute = {
      ...state,
      residents: state.residents.map((resident) => resident.id === targetId
        ? { ...resident, behavior: walkingRoute }
        : resident),
    };

    const application = summonResidentToPlaza(map, context, stateWithRoute, targetId);
    const appliedTarget = application.state.residents.find(({ id }) => id === targetId);

    expect(application.position).toEqual({ x: 15, y: 15 });
    expect(appliedTarget?.position).toEqual(application.position);
    expect(appliedTarget?.behavior).toEqual({
      kind: 'idle',
      remainingMs: targetBefore.behaviorProfile.minimumIdleMs,
    });
    expect(application.state.residents.map(({ id }) => id)).toEqual([targetId, otherId]);
    expect(application.state.residents).toHaveLength(stateWithRoute.residents.length);
    expect(application.state.residents.find(({ id }) => id === otherId))
      .toBe(stateWithRoute.residents.find(({ id }) => id === otherId));
  });

  it('returns unavailable without changing state when the target ID is absent', () => {
    const map = mapWithPlaza(4, 4);
    const context = createResidentSimulationContext(createNavigationGrid(map));
    const state = createResidentSimulationState(context, [
      simulationInput('demo-resident-present', { x: 5, y: 5 }),
    ], 19);

    const application = summonResidentToPlaza(map, context, state, 'demo-resident-absent');

    expect(application).toEqual({ state, position: null });
    expect(application.state).toBe(state);
  });

  it('returns unavailable without changing any position when every plaza tile is occupied', () => {
    const map = mapWithPlaza(4, 4);
    const context = createResidentSimulationContext(createNavigationGrid(map));
    const targetId = 'demo-resident-target';
    const state = createResidentSimulationState(context, [
      simulationInput(targetId, { x: 5, y: 5 }),
      simulationInput('demo-resident-northwest', { x: 15, y: 15 }),
      simulationInput('demo-resident-northeast', { x: 25, y: 15 }),
      simulationInput('demo-resident-southwest', { x: 15, y: 25 }),
      simulationInput('demo-resident-southeast', { x: 25, y: 25 }),
    ], 23);

    const application = summonResidentToPlaza(map, context, state, targetId);

    expect(application.position).toBeNull();
    expect(application.state).toBe(state);
    expect(application.state.residents.map(({ position }) => position))
      .toEqual(state.residents.map(({ position }) => position));
  });

  it('repeats a summon on the target Resident own closest tile without adding a Resident', () => {
    const map = mapWithPlaza(4, 4);
    const context = createResidentSimulationContext(createNavigationGrid(map));
    const targetId = 'demo-resident-mail';
    const inputs = [
      simulationInput(targetId, { x: 15, y: 15 }),
      simulationInput('demo-resident-library', { x: 35, y: 35 }),
    ];
    const state = createResidentSimulationState(context, inputs, 31);

    const firstApplication = summonResidentToPlaza(map, context, state, targetId);
    const repeatedApplication = summonResidentToPlaza(map, context, firstApplication.state, targetId);

    expect(firstApplication.position).toEqual({ x: 15, y: 15 });
    expect(repeatedApplication.position).toEqual(firstApplication.position);
    expect(repeatedApplication.state.residents.map(({ id }) => id)).toEqual([targetId, 'demo-resident-library']);
    expect(repeatedApplication.state.residents).toHaveLength(state.residents.length);
  });
});
