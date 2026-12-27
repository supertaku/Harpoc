import { labTheme } from '../model';
import type { Place } from './board';
import { cafe } from './cafe';
import { camp } from './camp';
import { downtown } from './downtown';
import { home } from './home';
import { hoops } from './hoops';
import { labPlace } from './lab';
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
/** The lab for New arrivals is not in the list: nobody builds it by hand. On a card it has a few portals. */
export const placeOf = (theme: number): Place => (theme === labTheme ? labPlace(5) : places[theme]!);
export const isIndoor = (theme: number) => !!placeOf(theme).indoor;
