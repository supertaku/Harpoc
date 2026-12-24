import { cook, dine, lounge, nap, piano, play, watch, type Spot } from '../steps';
import { furniture, plant, lamp, door, window, picture, type IndoorScene } from './indoorKit';

const spots: Spot[] = [
  { id: 'big bed', quiet: true, seats: [{ x: 8.3, y: 29.8, steps: nap }, { x: 11.7, y: 29.8, steps: nap }] },
  { id: 'green bed', quiet: true, seats: [{ x: 23.4, y: 29.5, steps: nap }] },
  { id: 'blue bed', quiet: true, seats: [{ x: 31.4, y: 29.5, steps: nap }] },
  { id: 'stove', seats: [{ x: 70.6, y: 28.6, steps: cook }] },
  { id: 'dinner', shared: true, seats: [{ x: 74.9, y: 37.2, steps: dine('east', 'meal') }, { x: 85.1, y: 37.2, steps: dine('west', 'pasta') }] },
  { id: 'television', shared: true, quiet: true, seats: [{ x: 9.5, y: 51.4, steps: watch }, { x: 15.5, y: 51.4, steps: watch }] },
  { id: 'sofa', shared: true, quiet: true, seats: [{ x: 79.5, y: 50.9, steps: lounge(7) }, { x: 86.5, y: 50.9, steps: lounge(7) }] },
  { id: 'piano', seats: [{ x: 71, y: 78.3, steps: piano }] },
  { id: 'toy town', shared: true, seats: [{ x: 7, y: 79.4, steps: play('east', '🚗') }, { x: 13.4, y: 78.4, steps: play('west', '🚕') }] },
  { id: 'train', shared: true, seats: [{ x: 24, y: 79.4, steps: play('east', '🚂') }] },
];

// Six small rooms around the hall: bedroom, kitchen, television corner, fireside, playroom and music corner.
export const home: IndoorScene = {
  spots, floor: 'home', wall: 'home', ground: '#D5B88F',
  rooms: [
    { x: 0, y: 23.5, width: 35, height: 18.4, floor: 'bedroom' }, { x: 65, y: 23.5, width: 35, height: 18.4, floor: 'kitchen' },
    { x: 0, y: 70, width: 35, height: 16, floor: 'cafe' }, { x: 65, y: 70, width: 35, height: 16, floor: 'library' },
  ],
  walls: [
    { x: 0, width: 35, base: 23.5, wall: 'bedroom' }, { x: 65, width: 35, base: 23.5, wall: 'kitchen' },
    { x: 0, width: 35, base: 45, wall: 'home' }, { x: 65, width: 35, base: 45, wall: 'home' },
    { x: 0, width: 35, base: 70, wall: 'playroom' }, { x: 65, width: 35, base: 70, wall: 'studio' },
  ],
  edge: [door, window(10), window(27.4), window(82.5, 'curtain.red'), picture(18.6, 'night'), picture(58, 'flower'), picture(61.4, 'boat'),
    plant(2.6, 84.6), plant(97.4, 84.6), plant(43.4, 26), plant(56.6, 26)],
  rugs: [furniture('rug.red', 50, 52.4, 13.6), furniture('rug.leaf', 50, 30, 6.8), furniture('rug.round', 16, 36.4, 7.2), furniture('rug.blue', 12.5, 54, 13.6), furniture('rug.long', 50, 38, 13.6), furniture('rug.leaf', 24, 65.4, 6.8),
    furniture('rug.green', 83, 54.6, 10.2), furniture('rug.town', 10.2, 81, 13.6), furniture('rug.red', 83, 82.4, 13.6)],
  pieces: [
    // Bedroom
    ['furniture.bed.double.blue', 10, 31, 6.8], lamp(16.4, 28), furniture('bed.stripe.green', 23.4, 30.5, 5.95), furniture('bed.stripe.blue', 31.4, 30.5, 5.95),
    furniture('teddy', 27.4, 33.4, 4.25), furniture('plant.tall', 3, 28, 3.4), furniture('cabinet', 5, 41.2, 6.8), furniture('cabinet.glass', 12, 41.2, 6.8), furniture('computer.desk', 30, 40.6, 6.8), furniture('office.chair', 24.8, 40.4, 3.4),
    // Kitchen
    furniture('fridge', 66.9, 28, 3.4), furniture('stove', 70.6, 26.8, 3.4), ...[75.7, 82.5, 89.3].map((x) => furniture('kitchen.cabinet', x, 27.6, 6.8)),
    furniture('kitchen.sink', 82.5, 25.9, 6.8), furniture('coffee.machine', 88, 25.9, 3.4), furniture('fruit', 77, 25.7, 3.4), furniture('plant.big', 96, 27.6, 6.8),
    furniture('chair.east', 74.9, 37.5, 3.4), furniture('chair.west', 85.1, 37.5, 3.4), furniture('table.check', 80, 38.6, 6.8),
    furniture('sideboard', 69, 41.2, 6.8), furniture('flowers', 69, 39.4, 3.4), furniture('dessert.display', 95.8, 41.2, 6.8),
    // Television corner
    furniture('sofa.wide', 12.5, 53.4, 10.2), lamp(19.6, 52), furniture('plant.big', 3.6, 48.4, 6.8), furniture('bookshelf', 25.4, 48, 6.8), furniture('globe', 31, 47.4, 3.4),
    furniture('armchair', 26, 55, 3.4),
    // Craft table
    furniture('dining.table', 8, 64.6, 6.8), furniture('fruit', 8, 63, 3.4), furniture('chair.west', 13.1, 64.6, 3.4), furniture('keyboard', 31, 65.6, 6.8), furniture('plant.tall', 19, 65.6, 3.4),
    // Fireside
    furniture('bookshelf', 80, 47.6, 6.8), furniture('case', 87, 47.6, 6.8), furniture('shelf.blue', 94, 47.6, 6.8),
    furniture('sofa.red', 79.5, 51.6, 6.8), furniture('sofa.red', 86.5, 51.6, 6.8), furniture('sideboard', 83, 56.2, 6.8), lamp(74.6, 52),
    // Plant corner
    furniture('plant.big', 96, 65.4, 6.8), furniture('palm', 89.6, 65.6, 6.8), furniture('plant.tall', 84.6, 65, 3.4), furniture('armchair.tan', 78, 65, 4.7), furniture('flowers', 73.4, 65.4, 3.4), furniture('plant.tall', 68.4, 65.4, 3.4),
    // Playroom
    furniture('shelf.blue', 6, 73, 6.8), furniture('case', 13, 73, 6.8), furniture('train', 26, 84.6, 20.4), furniture('teddy', 20.6, 74, 4.25),
    ['ballbeach', 27.4, 75, 3.4], furniture('plant.big', 32, 73.4, 6.8),
    // Music corner
    furniture('piano', 71, 75.6, 6.8), furniture('piano.stool', 71, 77.9, 3.6), furniture('guitar', 77, 73.6, 3.4), furniture('harp', 82.4, 74.4, 6.8),
    furniture('speaker', 87.6, 74.4, 3.4), furniture('drums', 92.6, 75, 6.8), furniture('microphone', 86, 79, 3.4),
    // Hall
    furniture('plant.big', 38.6, 45, 6.8), furniture('plant.big', 61.4, 45, 6.8), furniture('museum.bench', 39, 66.6, 6.8), furniture('museum.bench', 61, 66.6, 6.8),
    lamp(37, 71), lamp(63, 71),
    furniture('sideboard', 39.6, 83.4, 6.8), furniture('case.walnut', 60.4, 84, 6.8), furniture('flowers', 39.6, 81.6, 3.4),
  ],
  food: [furniture('meal', 78.2, 36.6, 3.4), furniture('pasta', 81.8, 36.6, 3.4)],
  moving: [['television', 12.5, 45.4, 10.2], ['hearth', 72, 47.8, 6.8], ['cuckoo', 41, 23.6, 3.4], ['omelette', 71.9, 24.9, 6.8], ['coffee', 83, 54.8, 3.4]],
};
