import type { Vector2 } from '../../contracts/world';
import type { WorldMap, WorldObject } from '../../contracts/world-map';
import { doorwayFor } from '../simulation/doorway';

export interface SceneDestination {
  readonly sceneId: string;
  readonly spawnId: string;
}

/** Read the display-safe target from an authored Tiled entrance object. */
export function sceneDestinationForEntrance(object: WorldObject): SceneDestination | undefined {
  if (object.className !== 'entrance') return undefined;
  const sceneId = object.properties.targetSceneId;
  const spawnId = object.properties.targetSpawnId;
  if (typeof sceneId !== 'string' || !sceneId.trim()) return undefined;
  if (typeof spawnId !== 'string' || !spawnId.trim()) return undefined;
  return { sceneId: sceneId.trim(), spawnId: spawnId.trim() };
}

/** Resolve a named spawn point from a finite Tiled map. */
export function sceneSpawnPoint(map: WorldMap, spawnId: string): Vector2 | undefined {
  for (const layer of map.layers) {
    if (layer.kind !== 'object') continue;
    const spawn = layer.objects.find((object) =>
      object.className === 'spawn' && object.properties.spawnId === spawnId,
    );
    if (!spawn) continue;
    if (spawn.geometry.kind === 'point') return { x: spawn.geometry.x, y: spawn.geometry.y };
    if (spawn.geometry.kind === 'rectangle') {
      return { x: spawn.geometry.x + spawn.geometry.width / 2, y: spawn.geometry.y + spawn.geometry.height / 2 };
    }
    return { x: spawn.geometry.x + spawn.geometry.width / 2, y: spawn.geometry.y + spawn.geometry.height };
  }
  return undefined;
}

/** Find an authored entrance under a world point, with a one-tile reach for point objects. */
export function sceneEntranceAtPoint(map: WorldMap, point: Vector2): WorldObject | undefined {
  const pointReach = Math.max(map.tileSize.x, map.tileSize.y);
  const pointReachSquared = pointReach * pointReach;
  // The sprite can be several tiles above the walkable return marker.
  for (const layer of map.layers) {
    if (layer.kind !== 'object' || !layer.visible) continue;
    for (const object of layer.objects) {
      if (!object.properties.returnSpawn) continue;
      const door = doorwayFor(object, map.tileSize);
      if (!door || Math.abs(door.sill.x - point.x) > 12
        || point.y < door.sill.y - 28 || point.y > door.approach.y) continue;
      for (const group of map.layers) {
        if (group.kind === 'object' && group.visible) {
          const entrance = group.objects.find(o => o.className === 'entrance'
            && o.properties.returnSpawnId === door.returnSpawn);
          if (entrance) return entrance;
        }
      }
    }
  }
  for (const layer of map.layers) {
    if (layer.kind !== 'object' || !layer.visible) continue;
    for (const object of layer.objects) {
      if (!sceneDestinationForEntrance(object)) continue;
      const geometry = object.geometry;
      if (geometry.kind === 'point') {
        const dx = point.x - geometry.x;
        const dy = point.y - geometry.y;
        if (dx * dx + dy * dy <= pointReachSquared) return object;
      } else if (
        point.x >= geometry.x && point.x <= geometry.x + geometry.width &&
        point.y >= geometry.y && point.y <= geometry.y + geometry.height
      ) {
        return object;
      }
    }
  }
  return undefined;
}
