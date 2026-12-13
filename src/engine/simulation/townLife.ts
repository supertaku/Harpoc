import type { Direction, ResidentId, Vector2 } from '../../contracts/world';
import type { WorldMap, WorldObject } from '../../contracts/world-map';
import { doorwayFor, passageDuration, type Doorway } from './doorway';

const activities = {
  house: 'visit', modern: 'visit', sky: 'visit', camper: 'visit', terrace: 'visit', loft: 'visit',
  office: 'visit', power: 'visit', gym: 'play', bait: 'shop', bread: 'snack', foodshop: 'shop',
  mushroom: 'snack', shipbar: 'snack', drinking: 'snack', berryCart: 'shop', florist: 'shop', parlor: 'snack',
  cascade: 'watch', whale: 'watch', stoneAngel: 'watch', gardenBird: 'watch', windmill: 'watch',
  gardenTools: 'tend', cart: 'shop', trampoline: 'play', fishingRod: 'watch', lantern: 'watch',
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
  door?: Doorway;
  seated?: boolean;
  activity: Activity;
  direction: Direction;
  duration: number;
  destination: Vector2;
}
export interface Place {
  door?: Doorway;
  bench?: boolean;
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
      const activity = activities[role as keyof typeof activities];
      const door = doorwayFor(object, map.tileSize);
      if (door) {
        const approach = byCell.get(spotKey(door.approach));
        if (approach) places.push({ object, activity, door, spots: [approach] });
        continue;
      }
      if (role === 'fountain') {
        // Two pairs around the rim leave the axial path and summon tile open.
        const rim = [[-1.5, 0], [1.5, 0], [-0.5, 2], [0.5, 2]] as const;
        const spots = rim.flatMap(([across, down]) => {
          const p = byCell.get(spotKey({ x: x + across * dx, y: y + down * dy }));
          return p ? [p] : [];
        });
        if (spots.length) places.push({ object, activity, spots });
        continue;
      }
      const bench = role === 'bench' || role === 'seats';
      const score = (p: Vector2) => Math.abs(p.x - x) + 2 * Math.abs(p.y - y);
      // Query only the small apron in front of each venue.
      const candidates: Vector2[] = [];
      const left = Math.floor((x - 56 - map.bounds.x) / dx) * dx + dx / 2 + map.bounds.x;
      const top = Math.ceil((y - map.bounds.y - dy / 2) / dy) * dy + dy / 2 + map.bounds.y;
      for (let sy = top; sy <= y + 28; sy += dy) {
        for (let sx = left; sx <= x + 56; sx += dx) {
          const p = byCell.get(spotKey({ x: sx, y: sy }));
          if (p && score(p) <= 56 && (!bench || (sy === y && Math.abs(sx - x) <= dx))) candidates.push(p);
        }
      }
      // Favor a loose semicircle over filling the whole counter from left to right.
      candidates.sort((a,b) => score(a) - score(b));
      const spots: Vector2[] = [];
      for (const candidate of candidates) {
        if (spots.some(p => p.x === candidate.x && Math.abs(p.y - candidate.y) < dy * 2)) continue;
        if (!bench && spots.filter(p => p.y === candidate.y).length >= 2) continue;
        spots.push(candidate);
        if (spots.length === (bench ? 2 : 4)) break;
      }
      if (spots.length) places.push({ object, activity, spots, bench });
    }
  }
  const thresholds = new Set(places.flatMap(p => p.door ? [spotKey(p.door.approach)] : []));
  for (const place of places) {
    if (!place.door) place.spots = place.spots.filter(p => !thresholds.has(spotKey(p)));
  }
  return places.filter(p => p.spots.length);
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
  // Keep the shared-home thresholds free for the scene navigation shortcut.
  let choices = requested === undefined ? life.places.filter(p => !p.door?.returnSpawn) : life.places;
  if (requested !== undefined) choices = choices.filter(p => p.object.id === requested);
  else if (gathering) {
    const meeting = choices.filter(p => p.spots.length >= 4 && ['picnic', 'wish', 'rest', 'snack'].includes(p.activity))
      .sort((a, b) => Number(b.object.properties.role === 'fountain') - Number(a.object.properties.role === 'fountain'));
    const venue = meeting[((group ?? 0) * 17 + Math.floor(phase / 85000)) % meeting.length];
    if (venue) choices = [venue];
  } else if (position && choices.length > 24 && random < 0.92) {
    // Most errands stay local. Occasional trips and family visits cross districts.
    const nearby = choices.filter(({ spots }) => Math.abs(spots[0]!.x - position.x)
      + Math.abs(spots[0]!.y - position.y) <= 320);
    if (nearby.length) choices = nearby;
    const favorites = choices.filter(p => p.activity === preferred[index % preferred.length]);
    const errands = choices.filter(p => p.door);
    if (errands.length && random < 0.23) choices = errands;
    else if (favorites.length && random < 0.45) choices = favorites;
  } else if (random < 0.48) {
    const favorites = choices.filter(p => p.activity === preferred[index % preferred.length]);
    if (favorites.length) choices = favorites;
  }
  const start = Math.floor((random * 7 % 1) * choices.length);
  for (let n = 0; n < choices.length; n++) {
    const place = choices[(start + n) % choices.length]!;
    const destination = place.spots.find(p => !reserved.has(spotKey(p))
      || (requested !== undefined && position && spotKey(position) === spotKey(p)));
    if (!destination) continue;
    reserved.add(spotKey(destination));
    const chat = gathering && choices.length === 1;
    const g = place.object.geometry;
    const dx = g.kind === 'point' ? 0 : g.x + g.width / 2 - destination.x;
    const facing = Math.abs(dx) > 18 ? (dx > 0 ? 'east' : 'west') : 'north';
    return {
      destination,
      door: place.door, seated: place.bench,
      direction: chat || place.bench ? (dx >= 0 ? 'east' : 'west') : facing,
      activity: chat ? 'chat' : place.activity,
      duration: place.door ? 2 * passageDuration(place.door) + 1800 + Math.floor(random * 2700)
        : chat ? 16500 : (place.activity === 'rest' ? 8500 : 3700) + Math.floor(random * 3000),
    };
  }
}

