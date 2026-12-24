import manifest from '../../../../assets/manifests/limezu.json';
import { roomPixel } from '../steps';
import { furniture, type InnerWall } from './indoorKit';
import type { Piece } from './kit';

const widths = new Map(manifest.assets.map(({ id, dimensions }) => [id, dimensions.width]));
/** Any picture at its own size inside a room. Names without a dot are town props. */
export const put = (id: string, x: number, y: number): Piece =>
  [id, x, y, (widths.get(id.includes('.') ? id : 'prop.town.' + id) ?? 16) * roomPixel.x];
export const inside = (name: string, x: number, y: number) => put('furniture.indoor.' + name, x, y);

/** Walls that run up and down the room. The narrow wall at the bottom is where one ends. */
export const partition = (x: number, from: number, to: number): Piece[] =>
  Array.from({ length: Math.ceil((to - from) / 2.3) }, (_, i) => furniture('wall.side', x, Math.max(from + 2.36, to - i * 2.3), 2.34));
export const partitionEnd = (x: number, base: number, wall: string): InnerWall => ({ x: x - 0.75, width: 1.5, base, wall });
