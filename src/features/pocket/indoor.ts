import { cafe } from './maps/cafe';
import { home } from './maps/home';
import type { IndoorScene } from './maps/indoorKit';
import { library } from './maps/library';
import { museum } from './maps/museum';
import { office } from './maps/office';
import { studio } from './maps/studio';

export type { InnerWall } from './maps/indoorKit';

export const indoorScenes: Partial<Record<number, IndoorScene>> = {
  8: library, 9: cafe, 13: office, 14: home, 15: studio, 16: museum,
};
export const isIndoor = (theme: number) => indoorScenes[theme] !== undefined;
