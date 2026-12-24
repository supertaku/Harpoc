import { indoorScenes } from './indoor';
import { outdoor } from './maps';
import type { Piece } from './maps/kit';

export type { Piece } from './maps/kit';

// Grass and path colours outdoors, by a place's number in `templates`.
export const colours: { ground: string; path: string }[] = [
  { ground: '#B2E587', path: '#F8DFAD' },
  { ground: '#D3DED9', path: '#F8E4BB' },
  { ground: '#C5D1F5', path: '#E6F8FF' },
  { ground: '#BEE48B', path: '#FFE0A6' },
  { ground: '#8AC8AC', path: '#FFE0C7' },
  { ground: '#FFE5A6', path: '#FFF1BE' },
  { ground: '#EBD3A7', path: '#FFF0CD' },
  { ground: '#91C997', path: '#F1D19E' },
  { ground: '#C7E1AC', path: '#FFEBD0' },
  { ground: '#F8C6B9', path: '#FFF5D4' },
  { ground: '#B8DCB6', path: '#FDE2ED' },
  { ground: '#CCD6DD', path: '#FFF6EA' },
  { ground: '#444560', path: '#9B97BD' },
];

/** What moves on its own, such as a fountain or a cat. */
export const lifeFor = (theme: number): Piece[] => indoorScenes[theme]?.moving ?? outdoor[theme]?.life ?? [];

/** Everything that stands still where people walk, from back to front. */
export function propsFor(theme: number) {
  const indoor = indoorScenes[theme];
  return [...(indoor ? [...indoor.pieces, ...indoor.edge] : outdoor[theme]!.pieces)].sort((a, b) => a[2] - b[2]);
}

/** What fills the view beyond where anyone can walk. */
export const outskirts = (theme: number): Piece[] => outdoor[theme]?.border() ?? [];
