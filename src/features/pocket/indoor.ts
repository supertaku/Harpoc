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
const plant = (x: number, y: number): Piece => ['furniture.plant.potted', x, y, 4.3];
const lamp = (x: number, y: number): Piece => ['furniture.lamp.floor.blue', x, y, 2.3];

function edges(window = 'curtain.open'): Piece[] {
  return [
    ['interior.door.entry.wood', 50, 23.5, 10],
    furniture(window, 28, 22, 10), furniture(window, 72, 22, 10),
    plant(8, 28), plant(92, 28), plant(8, 81), plant(92, 81),
    lamp(4, 37), lamp(96, 37), lamp(4, 66), lamp(96, 66),
  ];
}

const library: IndoorScene = {
  floor: 'library', wall: 'library', ground: '#B99660', edge: edges(),
  rugs: [furniture('rug.red', 50, 47, 20), furniture('rug.blue', 50, 69, 20)],
  pieces: [
    ...[27, 37, 63, 73].flatMap((x) => [
      furniture('bookshelf', x, 32, 9), furniture('case', x, 43, 8.8),
      furniture('shelf.blue', x, 57, 9), furniture('case.walnut', x, 72, 8.8),
    ]),
    ...[11, 89].flatMap((x) => [
      furniture('case', x, 38, 9), furniture('bookshelf', x, 61, 9), furniture('shelf.blue', x, 76, 9),
    ]),
    furniture('desk.checkout', 47, 29, 5), furniture('desk.register', 53, 29, 5),
    furniture('reading.desk', 44, 38, 6), furniture('reading.desk', 56, 38, 6),
    furniture('desk.notes', 44, 62, 5), furniture('reading.desk', 56, 62, 6),
    furniture('desk.notes', 44, 77, 5), furniture('desk.notes', 56, 77, 5),
    furniture('globe', 22, 47, 3.3), furniture('globe', 78, 47, 3.3),
    furniture('cabinet.glass', 15, 32, 7), furniture('noticeboard', 85, 33, 7),
    plant(20, 69), plant(80, 69), lamp(31, 49), lamp(69, 49),
  ],
};

const cafeTable = (x: number, y: number) => [
  furniture('dining.table', x, y, 7.2),
  furniture('chair.east', x - 5.1, y, 3.1),
  furniture('chair.west', x + 5.1, y, 3.1),
];
const tables: [number, number][] = [
  [16, 37], [38, 42], [62, 42], [84, 37], [20, 63], [38, 63], [62, 63], [80, 63], [35, 77], [65, 77],
];
const meals = ['meal', 'pasta', 'salad'];
const cafe: IndoorScene = {
  floor: 'cafe', wall: 'cafe', ground: '#E8CBC0', edge: edges('curtain.red'),
  rugs: [furniture('rug.red', 27, 52, 16), furniture('rug.red', 73, 52, 16)],
  pieces: [
    ...tables.flatMap(([x, y]) => cafeTable(x, y)),
    ...[26, 32, 38].map((x, i) => furniture(['ice.display', 'ice.display.blue', 'ice.display.cream'][i]!, x, 28, 5.9)),
    furniture('ice.menu', 32, 24, 6), furniture('ice.counter.left', 21, 28, 4.5),
    furniture('ice.counter.right', 43, 28, 4.5), furniture('cafe.cups', 58, 28, 6),
    furniture('cafe.cones', 65, 28, 6), furniture('coffee.machine', 72, 28, 5),
    furniture('dessert.display', 80, 28, 8), furniture('fridge', 88, 28, 4),
    plant(27, 55), plant(73, 55), furniture('flowers', 10, 53, 4), furniture('flowers', 90, 53, 4),
  ],
  food: tables.flatMap(([x, y], i) => [
    furniture(meals[i % 3]!, x - 1.8, y - 1.8, 2.7),
    furniture(meals[(i + 1) % 3]!, x + 1.8, y - 1.8, 2.7),
  ]),
  diners: tables.filter((_, i) => [1, 2, 4, 5, 6, 7, 9].includes(i)).flatMap(([x, y], i) => [
    { x: x - 5.1, y: y + 0.45, direction: 'east', food: meals[i % 3]! },
    { x: x + 5.1, y: y + 0.45, direction: 'west', food: meals[(i + 1) % 3]! },
  ]),
};

const office: IndoorScene = {
  floor: 'office', wall: 'office', ground: '#BCCBD4', edge: edges(),
  rugs: [furniture('rug.blue', 50, 35, 28), furniture('rug.blue', 50, 76, 24)],
  pieces: [
    ...[13, 26, 39, 61, 74, 87].flatMap((x, i) => [
      furniture(i % 2 ? 'computer.desk' : 'computer.desk.plain', x, 43, 8),
      furniture('office.chair', x, 45.8, 3.4),
      furniture(i % 2 ? 'computer.desk.plain' : 'computer.desk', x, 60, 8),
      furniture('office.chair', x, 62.8, 3.4),
    ]),
    furniture('meeting.table', 37, 34, 11), furniture('meeting.table', 63, 34, 11),
    furniture('presentation', 37, 29, 4.5), furniture('presentation', 63, 29, 4.5),
    ...[30, 44, 56, 70].map((x) => furniture('meeting.chair', x, 34, 4)),
    furniture('computer.desk', 17, 29, 7), furniture('cabinet', 83, 29, 7),
    furniture('sofa.red', 36, 75, 10), furniture('sofa.red', 64, 75, 10),
    furniture('table.beige', 36, 79, 6), furniture('table.beige', 64, 79, 6),
    furniture('coffee.machine', 80, 76, 5), furniture('sideboard', 84, 78, 7),
    plant(20, 68), plant(80, 68), plant(49, 29), lamp(20, 47), lamp(80, 47),
  ],
};

const home: IndoorScene = {
  floor: 'home', wall: 'home', ground: '#D5B88F', edge: edges('curtain.red'),
  rugs: [furniture('rug.green', 35, 47, 25), furniture('rug.blue', 65, 63, 24)],
  pieces: [
    ...[20, 40, 65, 82].map((x) => ['furniture.bed.double.blue', x, 32, 6.5] as Piece),
    ...[11, 29, 73, 91].map((x) => furniture('cabinet', x, 32, 5.8)),
    furniture('sofa.red', 35, 42, 12), ['furniture.seat.lounge.warm', 27, 49, 7],
    furniture('table.beige', 39, 47, 9), furniture('flowers', 44, 45, 4),
    furniture('computer.desk', 78, 42, 9), furniture('office.chair', 78, 46, 4), plant(65, 41),
    ...[14, 22, 30].map((x) => furniture('kitchen.cabinet', x, 62, 8)),
    furniture('kitchen.sink', 22, 59, 7), furniture('fridge', 8, 62, 5),
    furniture('coffee.machine', 30, 59, 5), ...cafeTable(36, 68), ...cafeTable(22, 74),
    furniture('sofa.red', 66, 60, 13), furniture('table.beige', 66, 65, 9),
    furniture('piano', 86, 64, 10), furniture('sideboard', 61, 74, 12),
    furniture('cabinet.glass', 78, 74, 7), furniture('armchair', 83, 76, 6),
    plant(18, 40), plant(44, 76), lamp(27, 40), lamp(75, 60),
  ],
};

const studio: IndoorScene = {
  floor: 'studio', wall: 'studio', ground: '#ABA3B8', edge: edges(),
  rugs: [furniture('rug.red', 33, 43, 32), furniture('rug.blue', 67, 67, 32)],
  pieces: [
    furniture('piano', 32, 38, 13), furniture('piano.stool', 32, 42, 4),
    furniture('drums', 64, 37, 13), furniture('speaker', 54, 36, 6), furniture('speaker', 75, 36, 6),
    furniture('microphone', 64, 42, 3.5), furniture('microphone', 38, 44, 3.5),
    ...[17, 24, 31, 38].map((x, i) => furniture(i % 2 ? 'guitar' : 'guitar.electric', x, 62, 4.5)),
    furniture('harp', 28, 35, 9), furniture('keyboard', 63, 61, 11),
    furniture('piano.stool', 63, 64, 4), furniture('speaker', 73, 65, 6),
    furniture('drums', 82, 62, 12), furniture('piano', 25, 75, 10), furniture('piano.stool', 25, 79, 4),
    furniture('sofa.red', 50, 76, 13), furniture('sofa.red', 80, 77, 13),
    furniture('speaker', 15, 45, 6), furniture('speaker', 85, 45, 6), plant(15, 73), plant(85, 73),
  ],
};

const museum: IndoorScene = {
  floor: 'museum', wall: 'museum', ground: '#E3D1AC', edge: edges(),
  rugs: [furniture('rug.red', 50, 38, 27), furniture('rug.red', 50, 73, 27)],
  pieces: [
    ...[12, 23, 34, 66, 77, 88].map((x, i) => furniture(['painting.landscape', 'painting.abstract', 'painting.wave'][i % 3]!, x, 28, 7)),
    furniture('statue', 37, 40, 8), furniture('statue', 63, 40, 8),
    ...[16, 28, 72, 84].flatMap((x) => [
      furniture('museum.vase', x, 45, 6), furniture('artifact', x, 65, 7),
    ]),
    furniture('museum.vase.pink', 37, 57, 7), furniture('museum.vase.pink', 63, 57, 7),
    furniture('museum.bench', 23, 54, 10), furniture('museum.bench', 77, 54, 10),
    furniture('fossil', 38, 70, 12), furniture('fossil.case', 62, 70, 13),
    furniture('museum.sign', 32, 74, 4), furniture('museum.sign', 68, 74, 4),
    furniture('museum.bench', 40, 80, 10), furniture('museum.bench', 60, 80, 10),
    plant(8, 57), plant(92, 57), lamp(9, 72), lamp(91, 72),
  ],
};

export const indoorScenes: Partial<Record<number, IndoorScene>> = {
  8: library, 9: cafe, 13: office, 14: home, 15: studio, 16: museum,
};
export const isIndoor = (theme: number) => indoorScenes[theme] !== undefined;
