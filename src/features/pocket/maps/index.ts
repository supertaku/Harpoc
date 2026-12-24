import type { Spot } from '../steps';
import { indoorScenes } from '../indoor';
import type { Outdoor } from './kit';
import { meadow } from './meadow';
import { downtown } from './downtown';
import { hoops } from './hoops';
import { orbit } from './orbit';
import { pier } from './pier';
import { park } from './park';
import { sanctuary } from './sanctuary';
import { rescue } from './rescue';
import { mushrooms } from './mushrooms';
import { camp } from './camp';
import { market } from './market';

// Places laid out by hand, by their number in `templates`. Interiors are listed in indoor.ts.
export const outdoor: Partial<Record<number, Outdoor>> = {
  0: meadow,
  1: downtown,
  2: orbit,
  3: park,
  4: hoops,
  5: pier,
  6: market,
  7: camp,
  10: mushrooms,
  11: rescue,
  12: sanctuary,
};
export const spots: Partial<Record<number, Spot[]>> = {
  ...Object.fromEntries(Object.entries(outdoor).map(([theme, place]) => [theme, place!.spots])),
  ...Object.fromEntries(Object.entries(indoorScenes).flatMap(([theme, scene]) => (scene?.spots ? [[theme, scene.spots]] : []))),
};
