import type { Spot } from '../steps';
import type { Piece } from './kit';

export type Diner = { x: number; y: number; direction: 'east' | 'west'; food: string };
export type IndoorScene = {
  floor: string;
  wall: string;
  ground: string;
  edge: Piece[];
  rugs: Piece[];
  pieces: Piece[];
  food?: Piece[];
  diners?: Diner[];
  // Rooms inside the building: their own floor, and the wall behind them.
  rooms?: { x: number; y: number; width: number; height: number; floor: string }[];
  walls?: InnerWall[];
  // Things to do.
  spots?: Spot[];
  // Things that move, such as a fire or a clock.
  moving?: Piece[];
};
export type InnerWall = { x: number; width: number; base: number; wall: string };

export const furniture = (name: string, x: number, y: number, width: number): Piece => [
  'furniture.indoor.' + name, x, y, width,
];
// Widths follow the art's own size, so people and furniture always match.
export const plant = (x: number, y: number): Piece => ['furniture.plant.potted', x, y, 3.4];
export const bush = (x: number, y: number): Piece => furniture('plant.big', x, y, 6.7);
export const lamp = (x: number, y: number): Piece => ['furniture.lamp.floor.blue', x, y, 3];
export const door: Piece = ['interior.door.entry.wood', 50, 23.5, 6.7];
// Windows and pictures hang on the back wall.
export const window = (x: number, curtain = 'curtain.open'): Piece => furniture(curtain, x, 23.1, 10);
export const picture = (x: number, name: string): Piece => furniture('picture.' + name, x, 22.6, 3.4);

export const cafeTable = (x: number, y: number) => [
  furniture('dining.table', x, y, 7.2),
  furniture('chair.east', x - 5.1, y, 3.1),
  furniture('chair.west', x + 5.1, y, 3.1),
];
