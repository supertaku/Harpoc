import type { Direction, ResidentId, Vector2 } from '../../contracts/world';
import type { WorldMap, WorldObject } from '../../contracts/world-map';

const activities = {
  fruit: 'shop', market: 'shop', shop: 'shop', bakery: 'snack', fries: 'snack',
  sweets: 'snack', lemonade: 'snack', truck: 'snack', picnic: 'picnic', bench: 'rest',
  fountain: 'wish', apple: 'pick', busstop: 'wait', clock: 'wait',
  table: 'picnic', mat: 'picnic', seats: 'rest', log: 'rest', glasshouse: 'tend',
  flowerCart: 'shop', sale: 'shop', kiosk: 'shop', mall: 'shop', hardware: 'shop',
  coffee: 'snack', gelato: 'snack', candy: 'snack', pizza: 'snack', tacos: 'snack', ice: 'snack',
  post: 'mail', mailbox: 'mail', blueBox: 'mail', beacon: 'wish', spring: 'wish',
  fire: 'rest', tent: 'rest', guitar: 'dance', violin: 'dance', dj: 'dance',
  school: 'read', treehouse: 'read', board: 'read', ball: 'play', basketball: 'play',
  slide: 'play', swing: 'play', pony: 'play', sandbox: 'play', castle: 'play',
  aquarium: 'tend', cat: 'play', stove: 'rest', tea: 'snack', books: 'read', desk: 'read', fern: 'tend',
} as const;
export type Activity = typeof activities[keyof typeof activities] | 'chat' | 'wave';
export interface Visit {
  activity: Activity;
  direction: Direction;
  duration: number;
  destination: Vector2;
}
export interface Place {
  object: WorldObject;
  activity: Activity;
  spots: Vector2[];
}
export interface TownLife {
  places: Place[];
  groups: ReadonlyMap<ResidentId, number>;
}

/** Derive standing positions from the artwork footprint and the same grid as A*. */
export function townPlaces(map: WorldMap, walkable: readonly Vector2[]): Place[] {
  const places: Place[] = [];
  const byCell = new Map(walkable.map(p => [spotKey(p), p]));
  const { x: dx, y: dy } = map.tileSize;
  for (const layer of map.layers) {
    if (layer.kind !== 'object') continue;
    for (const object of layer.objects) {
      const g = object.geometry;
      const role = object.properties.role;
      if (g.kind === 'point' || typeof role !== 'string' || !Object.prototype.hasOwnProperty.call(activities, role)) continue;
      const x = g.x + g.width / 2;
      const y = g.y + g.height + map.tileSize.y / 2;
      const score = (p: Vector2) => Math.abs(p.x - x) + 2 * Math.abs(p.y - y);
      // Query only the small apron in front of each venue.
      const candidates: Vector2[] = [];
      const left = Math.floor((x - 56 - map.bounds.x) / dx) * dx + dx / 2 + map.bounds.x;
      const top = Math.ceil((y - map.bounds.y - dy / 2) / dy) * dy + dy / 2 + map.bounds.y;
      for (let sy = top; sy <= y + 28; sy += dy) {
        for (let sx = left; sx <= x + 56; sx += dx) {
          const p = byCell.get(spotKey({ x: sx, y: sy }));
          if (p && score(p) <= 56) candidates.push(p);
        }
      }
      const spots = candidates.sort((a,b) => score(a) - score(b)).slice(0, 8);
      if (spots.length) places.push({ object, activity: activities[role as keyof typeof activities], spots });
    }
  }
  return places;
}

export function destinationAt(map: WorldMap, point: Vector2) {
  for (const layer of map.layers) {
    if (layer.kind !== 'object') continue;
    const hit = layer.objects.find(({ geometry: g, properties: { role } }) =>
      typeof role === 'string' && Object.prototype.hasOwnProperty.call(activities, role)
      && g.kind !== 'point' && point.x >= g.x && point.x <= g.x + g.width
      && point.y >= g.y && point.y <= g.y + g.height);
    if (hit) return hit.id;
  }
}

export function spotKey(p: Vector2) {
  return p.y * 65536 + p.x;
}

/** Stagger social hours by group. Reserve a different cell for each arrival. */
export function chooseVisit(
  life: TownLife, id: ResidentId, index: number, elapsed: number,
  random: number, reserved: Set<number>, requested?: number, position?: Vector2,
): Visit | undefined {
  const group = life.groups.get(id);
  const phase = elapsed + (group ?? 0) * 17000;
  const gathering = requested === undefined && group !== undefined && phase % 85000 < 27000;
  const preferred: Activity[] = ['snack', 'pick', 'rest', 'shop', 'wish', 'dance', 'play', 'read', 'tend', 'mail'];
  let choices = life.places;
  if (requested !== undefined) choices = choices.filter(p => p.object.id === requested);
  else if (gathering) {
    const meeting = choices.filter(p => ['picnic', 'wish', 'rest', 'snack'].includes(p.activity));
    const venue = meeting[((group ?? 0) * 17 + Math.floor(phase / 85000)) % meeting.length];
    if (venue) choices = [venue];
  } else if (position && choices.length > 24 && random < 0.92) {
    // Most errands stay local. Occasional trips and family visits cross districts.
    const nearby = choices.filter(({ spots }) => Math.abs(spots[0]!.x - position.x)
      + Math.abs(spots[0]!.y - position.y) <= 320);
    if (nearby.length) choices = nearby;
    const favorites = choices.filter(p => p.activity === preferred[index % preferred.length]);
    if (favorites.length && random < 0.4) choices = favorites;
  } else if (random < 0.48) {
    const favorites = choices.filter(p => p.activity === preferred[index % preferred.length]);
    if (favorites.length) choices = favorites;
  }
  const start = Math.floor((random * 7 % 1) * choices.length);
  for (let n = 0; n < choices.length; n++) {
    const place = choices[(start + n) % choices.length]!;
    const destination = place.spots.find(p => !reserved.has(spotKey(p)));
    if (!destination) continue;
    reserved.add(spotKey(destination));
    const chat = gathering && choices.length === 1;
    return {
      destination,
      direction: chat ? (destination.x <= place.spots[0]!.x ? 'east' : 'west') : 'north',
      activity: chat ? 'chat' : place.activity,
      duration: chat ? 16500 : (place.activity === 'rest' ? 8500 : 3700) + Math.floor(random * 3000),
    };
  }
}

