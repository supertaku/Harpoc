import type { Piece } from './scenery';

type Diner = { x: number; y: number; direction: 'east' | 'west'; food: string };
type IndoorScene = {
  floor: string;
  wall: string;
  ground: string;
  edge: Piece[];
  rugs: Piece[];
  pieces: Piece[];
  food?: Piece[];
  diners?: Diner[];
};

const furniture = (name: string, x: number, y: number, width: number): Piece => [
  'furniture.indoor.' + name, x, y, width,
];
// Widths follow the art's own size, so people and furniture always match.
const plant = (x: number, y: number): Piece => ['furniture.plant.potted', x, y, 3.4];
const bush = (x: number, y: number): Piece => furniture('plant.big', x, y, 6.7);
const lamp = (x: number, y: number): Piece => ['furniture.lamp.floor.blue', x, y, 3];
const door: Piece = ['interior.door.entry.wood', 50, 23.5, 6.7];
// Windows and pictures hang on the back wall.
const window = (x: number, curtain = 'curtain.open'): Piece => furniture(curtain, x, 23.1, 10);
const picture = (x: number, name: string): Piece => furniture('picture.' + name, x, 22.6, 3.4);

const shelves = (xs: number[], y: number) => xs.map((x, i) =>
  furniture(['bookshelf', 'case', 'shelf.blue', 'case.walnut'][i % 4]!, x, y, 7.4));

const library: IndoorScene = {
  floor: 'library', wall: 'library', ground: '#A9805F',
  edge: [door, window(16, 'curtain.tan'), window(33, 'curtain.tan'), window(67, 'curtain.tan'), window(84, 'curtain.tan'),
    bush(5, 84), bush(95, 84), plant(41, 26), plant(59, 26)],
  rugs: [furniture('rug.royal', 50, 57.5, 21), furniture('rug.red', 17, 71.5, 17), furniture('rug.blue', 83, 71.5, 17)],
  pieces: [
    ...shelves([7, 15, 23, 31], 30), ...shelves([69, 77, 85, 93], 30),
    ...shelves([9, 17, 25], 42), ...shelves([75, 83, 91], 42),
    ...shelves([9, 17, 25], 54), ...shelves([75, 83, 91], 54),
    furniture('desk.checkout', 47, 33, 4), furniture('desk.register', 52, 33, 4), plant(57, 33),
    furniture('reading.desk', 12, 68, 5), furniture('reading.desk', 22, 68, 5), lamp(17, 65), furniture('armchair', 5, 72, 4),
    furniture('desk.notes', 78, 68, 4.4), furniture('desk.notes', 88, 68, 4.4), lamp(83, 65), furniture('armchair', 95, 72, 4),
    furniture('globe', 35, 41, 3), furniture('globe', 65, 41, 3), furniture('noticeboard', 37, 30, 6),
    ...shelves([28, 36], 80), ...shelves([64, 72], 80), furniture('cabinet.glass', 14, 82, 6.4), furniture('cabinet.glass', 86, 82, 6.4),
    plant(34, 55), plant(66, 55),
  ],
};

const cafeTable = (x: number, y: number) => [
  furniture('dining.table', x, y, 7.2),
  furniture('chair.east', x - 5.1, y, 3.1),
  furniture('chair.west', x + 5.1, y, 3.1),
];
const tables: [number, number][] = [
  [13, 42], [31, 42], [69, 42], [87, 42], [13, 55], [87, 55], [13, 68], [31, 70], [69, 70], [87, 68],
];
const meals = ['meal', 'pasta', 'salad'];
const cafe: IndoorScene = {
  floor: 'cafe', wall: 'cafe', ground: '#E9DCCB',
  edge: [door, window(61, 'curtain.red'), window(75, 'curtain.red'), window(89, 'curtain.red'),
    bush(5, 84), bush(95, 84), plant(43, 26), plant(57, 26)],
  rugs: [furniture('rug.royal', 50, 57.5, 21), furniture('rug.long', 50, 78, 14)],
  pieces: [
    furniture('ice.menu', 13, 23.4, 6), furniture('ice.menu', 26, 23.4, 6),
    ...tables.flatMap(([x, y]) => cafeTable(x, y)),
    ...[13, 19, 25].map((x, i) => furniture(['ice.display', 'ice.display.blue', 'ice.display.cream'][i]!, x, 30, 5.9)),
    furniture('ice.counter.left', 8, 30, 4.5), furniture('ice.counter.right', 30, 30, 4.5),
    furniture('fridge', 37, 28, 4), furniture('cafe.cups', 63, 28.5, 6), furniture('cafe.cones', 69, 28.5, 6),
    furniture('coffee.machine', 75.5, 28.5, 5), furniture('dessert.display', 83, 28.5, 8), furniture('fridge', 91, 28, 4),
    furniture('flowers', 34, 57, 4), furniture('flowers', 66, 57, 4), lamp(4, 49), lamp(96, 49), lamp(4, 62), lamp(96, 62),
    furniture('sofa.red', 38, 78, 7), furniture('sofa.red', 62, 78, 7), plant(33, 78), plant(67, 78),
  ],
  food: tables.flatMap(([x, y], i) => [
    furniture(meals[i % 3]!, x - 1.8, y - 1.2, 2.7),
    furniture(meals[(i + 1) % 3]!, x + 1.8, y - 1.2, 2.7),
  ]),
  diners: tables.filter((_, i) => [0, 1, 3, 4, 7, 8, 9].includes(i)).flatMap(([x, y], i) => [
    { x: x - 5.1, y: y + 0.45, direction: 'east', food: meals[i % 3]! },
    { x: x + 5.1, y: y + 0.45, direction: 'west', food: meals[(i + 1) % 3]! },
  ]),
};

const office: IndoorScene = {
  floor: 'office', wall: 'office', ground: '#C6D3DE',
  edge: [door, window(15), window(30), window(70), window(85),
    bush(5, 84), bush(95, 84), plant(42, 26), plant(58, 26)],
  rugs: [furniture('rug.royal', 50, 57.5, 21), furniture('rug.blue', 17, 79, 18), furniture('rug.blue', 82, 39.5, 20)],
  pieces: [
    ...[9, 19, 29].flatMap((x, i) => [furniture(i % 2 ? 'computer.desk' : 'computer.desk.plain', x, 34, 7.4), furniture('office.chair', x, 37, 3.2)]),
    ...[9, 19, 29].flatMap((x, i) => [furniture(i % 2 ? 'computer.desk.plain' : 'computer.desk', x, 48, 7.4), furniture('office.chair', x, 51, 3.2)]),
    ...[9, 19, 29].flatMap((x, i) => [furniture(i % 2 ? 'computer.desk' : 'computer.desk.plain', x, 62, 7.4), furniture('office.chair', x, 65, 3.2)]),
    furniture('projector', 82, 28.5, 13), furniture('meeting.table', 82, 37, 12.5),
    ...[77.5, 82, 86.5].map((x) => furniture('meeting.chair', x, 39, 4.2)),
    furniture('cabinet', 73, 50, 6), furniture('cabinet', 80, 50, 6), furniture('cabinet.glass', 87, 50, 6), furniture('coffee.machine', 94, 50, 5),
    ...cafeTable(76, 62), ...cafeTable(91, 62),
    furniture('sofa.red', 11, 74, 7), furniture('sofa.red', 22, 74, 7), furniture('table.beige', 17, 78, 5.4), lamp(5, 74), lamp(28, 74),
    furniture('armchair.grey', 73, 76, 4.6), furniture('armchair.grey', 83, 76, 4.6), furniture('table.beige', 78, 78, 5), furniture('sideboard', 92, 76, 7),
    plant(36, 40), plant(64, 40), plant(36, 68), plant(64, 68),
  ],
};

const home: IndoorScene = {
  floor: 'home', wall: 'home', ground: '#D5B88F',
  edge: [door, window(13), window(26), window(74, 'curtain.red'), window(87, 'curtain.red'),
    picture(35, 'night'), picture(39.5, 'boat'), picture(65, 'flower'), bush(5, 84), bush(95, 84), plant(43, 26), plant(57, 26)],
  rugs: [furniture('rug.royal', 50, 57.5, 21), furniture('rug.green', 18, 36.5, 16), furniture('rug.blue', 17, 58.5, 18),
    furniture('rug.red', 83, 77, 17)],
  pieces: [
    // Bedroom corner
    ['furniture.bed.double.blue', 13, 33.5, 6.8], ['furniture.bed.double.blue', 24, 33.5, 6.8],
    furniture('cabinet', 5, 29.5, 5.4), lamp(18.5, 31), furniture('sideboard', 32, 29, 6.7),
    // Reading corner by the fire
    furniture('fireplace', 69, 28, 7), furniture('bookshelf', 79, 28.5, 7), furniture('case', 87, 28.5, 7), furniture('globe', 94, 28.5, 3),
    furniture('armchair', 64, 34.5, 4), ['furniture.seat.lounge.warm', 74, 35, 5.4], furniture('table.beige', 69, 36.5, 4.4), lamp(60, 33),
    furniture('computer.desk', 89, 38, 7.4), furniture('office.chair', 89, 41, 3.2),
    // Living room
    furniture('sofa.red', 13, 54, 7), furniture('sofa.red', 21, 54, 7), furniture('table.beige', 17, 57.5, 6), furniture('flowers', 17, 55.3, 3),
    furniture('armchair', 7, 59, 4), lamp(4.5, 53), plant(28, 53),
    // Kitchen
    furniture('fridge', 70, 51, 4), furniture('stove', 74.6, 51, 3.4), ...[80, 87, 94].map((x) => furniture('kitchen.cabinet', x, 51, 7)),
    furniture('kitchen.sink', 80, 49.4, 5.4), furniture('coffee.machine', 87.5, 49.6, 3.6),
    ...cafeTable(76, 62), ...cafeTable(91, 62),
    // Music and games
    furniture('piano', 11, 74, 8), furniture('piano.stool', 11, 76.4, 3.6), furniture('guitar', 20, 72, 3.6), furniture('speaker', 26, 73, 4.6),
    furniture('sofa.red', 78, 73, 7), furniture('sofa.red', 87, 73, 7), furniture('table.beige', 83, 76.5, 5), furniture('cabinet.glass', 95, 72, 5.4),
    furniture('sideboard', 36, 82, 6.7), furniture('case.walnut', 64, 82, 7), lamp(28, 82), lamp(72, 82),
  ],
};

const studio: IndoorScene = {
  floor: 'studio', wall: 'studio', ground: '#ABA3B8',
  edge: [door, window(16), window(33), window(67), window(84), bush(5, 84), bush(95, 84), plant(43, 26), plant(57, 26)],
  rugs: [furniture('rug.royal', 50, 57.5, 21), furniture('rug.red', 18, 41, 20), furniture('rug.blue', 82, 41, 20), furniture('rug.red', 82, 76, 18)],
  pieces: [
    furniture('piano', 13, 38, 9), furniture('piano.stool', 13, 40.6, 3.6), furniture('harp', 24, 37, 7), furniture('microphone', 30, 40, 2.8),
    furniture('drums', 82, 38, 10), furniture('speaker', 72, 37, 5), furniture('speaker', 92, 37, 5), furniture('microphone', 76, 41, 2.8),
    ...[7, 13, 19, 25, 31].map((x, i) => furniture(i % 2 ? 'guitar' : 'guitar.electric', x, 53, 3.8)),
    furniture('keyboard', 13, 65, 8), furniture('piano.stool', 13, 67.5, 3.6), furniture('armchair.tan', 27, 66, 4.6),
    furniture('studio.screen', 80, 55.5, 10), furniture('workstation', 80, 59, 10), furniture('studio.light', 70, 60, 4.6), furniture('studio.light', 91, 60, 4.6), furniture('studio.camera', 80, 65, 3.8),
    furniture('sofa.red', 77, 73, 7), furniture('sofa.red', 87, 73, 7), furniture('table.beige', 82, 77, 5),
    furniture('cabinet', 12, 80, 6), furniture('cabinet', 20, 80, 6), furniture('drums', 34, 81, 9), furniture('speaker', 64, 81, 5),
    lamp(37, 34), lamp(63, 34), lamp(5, 64), lamp(95, 72), plant(35, 66), plant(65, 66),
  ],
};

const museum: IndoorScene = {
  floor: 'museum', wall: 'museum', ground: '#E3D1AC',
  edge: [door, bush(5, 84), bush(95, 84), plant(43, 26), plant(57, 26)],
  rugs: [furniture('rug.royal', 50, 57.5, 21), furniture('rug.long', 18, 49, 14), furniture('rug.long', 82, 49, 14)],
  pieces: [
    ...[8, 17, 26, 35, 65, 74, 83, 92].map((x, i) => furniture(['painting.landscape', 'painting.abstract', 'painting.wave'][i % 3]!, x, 22.9, i % 3 ? 5.4 : 3.6)),
    furniture('museum.bench', 13, 31, 8), furniture('museum.bench', 30, 31, 8), furniture('museum.bench', 70, 31, 8), furniture('museum.bench', 87, 31, 8),
    furniture('statue', 10, 45, 6.6), furniture('fossil', 20, 45, 10), furniture('museum.sign', 29, 45, 3.2),
    furniture('statue', 90, 45, 6.6), furniture('fossil.case', 79, 45, 10), furniture('museum.sign', 70, 45, 3.2),
    ...[8, 18, 28].flatMap((x, i) => [furniture(['museum.vase', 'artifact', 'museum.vase.pink'][i]!, x, 60, 5.4)]),
    ...[72, 82, 92].flatMap((x, i) => [furniture(['museum.vase.pink', 'artifact', 'museum.vase'][i]!, x, 60, 5.4)]),
    furniture('museum.bench', 18, 68, 8), furniture('museum.bench', 82, 68, 8),
    furniture('statue', 34, 79, 6.6), furniture('statue', 66, 79, 6.6), furniture('fossil.case', 16, 79, 10), furniture('artifact', 84, 79, 6),
    plant(35, 45), plant(65, 45), lamp(4, 58), lamp(96, 58),
  ],
};

export const indoorScenes: Partial<Record<number, IndoorScene>> = {
  8: library, 9: cafe, 13: office, 14: home, 15: studio, 16: museum,
};
export const isIndoor = (theme: number) => indoorScenes[theme] !== undefined;
