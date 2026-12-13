import type { Vector2 } from '../../contracts/world';
import type { WorldObject } from '../../contracts/world-map';

export interface Doorway {
  objectId: number;
  assetId: string;
  origin: Vector2;
  sill: Vector2;
  approach: Vector2;
  returnSpawn?: string;
}

/** Only the apron belongs to the navigation grid. The final steps are clipped to the facade. */
export function doorwayFor(object: WorldObject, tile: Vector2): Doorway | undefined {
  const { doorAsset, doorLeft, doorTop, doorCenter, doorSill, returnSpawn } = object.properties;
  const g = object.geometry;
  if (g.kind !== 'tile' || typeof doorAsset !== 'string' || typeof doorLeft !== 'number'
    || typeof doorTop !== 'number' || typeof doorCenter !== 'number' || typeof doorSill !== 'number') return;
  const origin = { x: g.x + doorLeft, y: g.y + g.height + doorTop };
  const sill = { x: origin.x + doorCenter, y: g.y + g.height - doorSill };
  return {
    objectId: object.id, assetId: doorAsset, origin, sill,
    approach: { x: (Math.floor(sill.x / tile.x) + 0.5) * tile.x, y: g.y + g.height + tile.y / 2 },
    returnSpawn: typeof returnSpawn === 'string' ? returnSpawn : undefined,
  };
}

export interface Passage {
  door: Doorway;
  duration: number;
  mode: 'visit' | 'enter' | 'exit';
}

export function passageDuration(door: Doorway) {
  return 900 + Math.round((door.approach.y - door.sill.y + 8) * 23);
}

/** Reverse the footwork on exit. Use the authored closing half of each 14-frame strip. */
export function passagePose({ door, duration, mode }: Passage, remaining: number) {
  const length = passageDuration(door);
  const leaving = mode === 'exit' || (mode === 'visit' && remaining <= length);
  const t = leaving ? length - remaining : duration - remaining;
  const fraction = Math.min(1, Math.max(0, (t - 450) / (length - 900)));
  const depth = leaving ? 1 - fraction : fraction;
  const frame = t < 450 ? Math.min(6, Math.floor(Math.max(0, t) / 68))
    : t < length - 450 ? 7 : Math.min(13, 8 + Math.floor((t - length + 450) / 75));
  const position = {
    x: door.approach.x + (door.sill.x - door.approach.x) * Math.min(1, depth * 3),
    y: door.approach.y + (door.sill.y - 8 - door.approach.y) * depth,
  };
  return {
    door, position, frame, leaving, moving: depth > 0 && depth < 1,
    opacity: Math.min(1, (1 - depth) * 4),
    clipTop: door.sill.y - 26,
  };
}
