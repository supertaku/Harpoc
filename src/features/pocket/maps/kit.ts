import manifest from '../../../../assets/manifests/limezu.json';
import { parkPixel, type Spot } from '../steps';
import type { Strip } from '../strips';

// What a place file needs. Pictures keep their own size, so people, trees and toys always match.
// x, baseline and width are percentages of the scene.
export type Piece = [string, number, number, number];
export type Outdoor = {
  pieces: Piece[];
  // Things that move.
  life: Piece[];
  // Beyond where anyone can walk, with a gap at each of the four ways out.
  border: () => Piece[];
  ground: Strip[];
  spots: Spot[];
};
const widths = new Map(manifest.assets.map(({ id, dimensions }) => [id, dimensions.width]));
export const at = (id: string, x: number, y: number): Piece =>
  [id, x, y, (widths.get(id.includes('.') ? id : 'prop.town.' + id) ?? 16) * parkPixel.x];
export const row = (id: string, y: number, xs: number[]) => xs.map((x) => at(id, x, y));
