import type { Piece } from './scenery';
import { materialAt } from './plans';
import { isIndoor } from './indoor';

// Set dressing beyond pedestrian limits. These sit behind the authored skyline
// or in foreground clusters, with a gap at the four travel targets.
const borders = [
  ['copse', 'pear', 'apple', 'hedgegreen', 'flowercart', 'yellow'],
  ['building.town.sky', 'building.town.terrace', 'bus', 'planter', 'kiosk', 'citylight'],
  ['building.town.power', 'building.town.glasshouse', 'solar', 'vent', 'air', 'antenna'],
  ['copse', 'oakwide', 'blossom', 'bush', 'picnic', 'lanternpost'],
  ['stands', 'building.town.gym', 'seats', 'cone', 'truck', 'stadium'],
  ['building.town.bait', 'palm', 'umbrella', 'castle', 'seaseat', 'pole'],
  ['building.town.bread', 'building.town.parlor', 'market', 'flowercart', 'lemonade', 'lanternpost'],
  ['copse', 'pine', 'spruce', 'log', 'tent', 'lanternpost'],
  ['building.town.loft', 'copse', 'elm', 'topiary', 'board', 'citylight'],
  ['building.town.parlor', 'blossom', 'ice', 'roses', 'table', 'citylight'],
  ['copse', 'blossom', 'elm', 'morels', 'orchid', 'lanternpost'],
  ['building.town.garage', 'building.town.brick', 'ambulance', 'planter', 'engine', 'signal'],
  ['building.town.sanctuary', 'pine', 'stoneangel', 'orchid', 'topiary', 'lanternpost'],
] as const;
export function outskirts(theme: number): Piece[] {
  if (isIndoor(theme)) return [];
  const [roof, tree, main, detail, stall, light] = borders[theme]!;
  const list: Piece[] = [];
  function add(id: string, x: number, y: number, w: number) {
    if (materialAt(theme, x / 100, y / 100) !== 'water') list.push([id, x, y, w]);
  }
  for (let i = 0; i < 7; i++) {
    const x = i * 16 + 2;
    add(i % 3 ? tree : roof, x, 7 + ((i * 7 + theme) % 5), 22 + (i % 2) * 5);
  }
  for (const side of [0, 1]) {
    const at = (x: number) => (side ? 100 - x : x);
    for (let i = 0; i < 6; i++) {
      const y = 29 + 10 * i + ((theme * 3 + i * 7) % 5);
      if (Math.abs(y - 50) < 3) continue;
      add(i % 3 === 1 ? main : i % 2 ? tree : stall, at(1.8 + ((theme + i) % 3)), y, i % 2 ? 10 : 8);
      add(i % 2 ? light : detail, at(6.5), y + 1.8, i % 2 ? 2.2 : 4);
    }
    for (let i = 0; i < 3; i++) {
      const x = at(7 + i * 15),
        y = 87 + ((i * 5 + theme + side) % 4);
      add(i % 2 ? stall : main, x, y, 10);
      add(light, at(13 + i * 15), y, 2.3);
      add(detail, at(4 + i * 15), y + 3, 4);
      add(i % 2 ? tree : roof, x, 102 + ((theme + i) % 4), 19);
    }
  }
  if (theme === 5)
    list.push(
      ['skiff', 12, 92, 13],
      ['searock', 37, 97, 7],
      ['searock', 96, 94, 7],
      ['skiff', 87, 33, 13],
      ['whale', 78, 75, 14],
      ['searock', 93, 64, 6],
    );
  else {
    add(detail, 46, 97, 5);
    add(main, 57, 99, 8);
  }
  return list;
}

// The original copse tile has straight joins for repeating maps. Freestanding
// trees keep the canopy silhouette intact where it meets an open lawn.
export function grove([id, x, y, width]: Piece, theme: number): Piece[] {
  if (id !== 'copse') return [[id, x, y, width]];
  const kinds = theme === 7 ? ['pine', 'spruce', 'pine'] : ['oakwide', 'elm', 'pear'];
  const count = Math.max(3, Math.ceil(width / 10));
  return Array.from({ length: count }, (_, i) => {
    const cx = x + width * ((i + 0.5) / count - 0.5);
    return [kinds[(i + theme) % 3]!, cx, y - ((i * 7 + theme) % 5), Math.min(24, width * 0.74) - (i % 4)];
  });
}
