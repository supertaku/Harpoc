import type { Place } from './board';
import { cafe } from './cafe';
import { camp } from './camp';
import { downtown } from './downtown';
import { home } from './home';
import { hoops } from './hoops';
import { library } from './library';
import { market } from './market';
import { meadow } from './meadow';
import { museum } from './museum';
import { mushrooms } from './mushrooms';
import { office } from './office';
import { orbit } from './orbit';
import { park } from './park';
import { pier } from './pier';
import { rescue } from './rescue';
import { sanctuary } from './sanctuary';
import { studio } from './studio';

// In the order of `templates`.
export const places: readonly Place[] = [
  meadow, downtown, orbit, park, hoops, pier, market, camp, library, cafe, mushrooms, rescue, sanctuary, office, home, studio, museum,
];
export const isIndoor = (theme: number) => !!places[theme]!.indoor;
