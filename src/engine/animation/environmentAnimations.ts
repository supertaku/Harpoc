import type { AssetRectangle } from '../../assets/types';

export interface EnvironmentAnimationDefinition {
  readonly assetId: string;
  readonly frames: readonly AssetRectangle[];
  readonly frameDurationMs: number;
}

function strip(name: string, width: number, height: number, count: number, frameDurationMs: number): EnvironmentAnimationDefinition {
  return {
    assetId: 'environment.' + name + '.sheet',
    frames: Array.from({ length: count }, (_, i) => ({ x: i * width, y: 0, width, height })),
    frameDurationMs,
  };
}

export const ENVIRONMENT_ANIMATIONS: Readonly<Record<string, EnvironmentAnimationDefinition>> = {
  'environment.lantern': strip('lantern', 48, 48, 4, 180),
  'environment.drinking': strip('drinking', 32, 48, 8, 140),
  'environment.shoal': strip('shoal', 32, 16, 6, 180),
  'environment.dragon': strip('dragon', 48, 48, 6, 210),
  'environment.ring': strip('ring', 32, 32, 6, 210),
  'environment.bigfountain': strip('bigfountain', 64, 80, 6, 140),
  // The bus waits, opens its door, waits again and closes it. Only the part around the door is drawn.
  'environment.busdoor': {
    assetId: 'environment.busdoor.sheet',
    frames: [...Array<number>(14).fill(0), 1, 2, 3, 4, 5, 6, ...Array<number>(14).fill(7), 8, 9, 10, 11, 12, 13, 14]
      .map((i) => ({ x: i * 64, y: 0, width: 40, height: 48 })),
    frameDurationMs: 150,
  },
  'environment.robot': strip('robot', 32, 32, 3, 90),
  'environment.carrier': strip('carrier', 48, 32, 3, 90),
  'environment.frog': strip('frog', 16, 16, 6, 230),
  'environment.trunk': strip('trunk', 48, 16, 8, 220),
  'environment.balloonred': strip('balloonred', 16, 32, 5, 190),
  'environment.balloonblue': strip('balloonblue', 16, 32, 5, 215),
  'environment.stew': strip('stew', 48, 32, 6, 140),
  'environment.waterjet': strip('waterjet', 48, 80, 4, 110),
  'environment.flame': strip('flame', 32, 32, 5, 130),
  'environment.firefighter': strip('firefighter', 48, 64, 6, 180),
  'environment.candelabra': strip('candelabra', 16, 48, 4, 150),
  'environment.candle': strip('candle', 16, 16, 4, 170),
  'environment.moonfountain': strip('moonfountain', 64, 80, 6, 150),
  'environment.flamingo': strip('flamingo', 32, 32, 6, 200),
  'environment.donut': strip('donut', 32, 32, 6, 180),
  'environment.singer': strip('singer', 16, 32, 6, 155),
  'environment.trampoline': strip('trampoline', 48, 80, 4, 180),
  'environment.cascade': strip('cascade', 48, 48, 6, 130),
  'environment.cat': strip('cat', 48, 16, 12, 170),
  'environment.aquarium': strip('aquarium', 32, 32, 8, 195),
  'environment.mill': strip('mill', 64, 128, 4, 170),
  'environment.dj': strip('dj', 48, 48, 12, 135),
  'environment.gull': strip('gull', 32, 32, 6, 190),
  'environment.buoy': strip('buoy', 32, 32, 8, 160),
  'environment.boat': strip('boat', 64, 32, 8, 180),
  'environment.fire': strip('fire', 16, 32, 6, 130),
  'environment.laundry': strip('laundry', 64, 48, 6, 180),
  'environment.crab': strip('crab', 32, 16, 10, 180),
  'environment.crow': strip('crow', 32, 16, 6, 210),
  'environment.fishing': strip('fishing', 80, 32, 8, 210),
  'environment.spring': strip('spring', 32, 48, 6, 150),
  'environment.swing': strip('swing', 48, 32, 8, 125),
  'environment.flag': strip('flag', 48, 144, 8, 135),
  'environment.pony': strip('pony', 32, 32, 8, 145),
  'environment.guitar': strip('guitar', 32, 32, 12, 155),
  'environment.violin': strip('violin', 32, 32, 12, 160),
  'environment.butterflyblue': strip('butterflyblue', 16, 16, 4, 130),
  'environment.butterflyred': strip('butterflyred', 16, 16, 4, 145),
  'environment.hearth': strip('hearth', 32, 48, 3, 150),
  'environment.television': strip('television', 48, 32, 24, 220),
  'environment.cuckoo': strip('cuckoo', 16, 32, 10, 160),
  'environment.omelette': strip('omelette', 32, 32, 8, 170),
  'environment.coffee': strip('coffee', 16, 32, 6, 210),
  'environment.oven': strip('oven', 32, 48, 4, 420),
  'environment.kneader': strip('kneader', 32, 32, 4, 150),
  'environment.spellbook': strip('spellbook', 32, 32, 36, 190),
  'environment.toybox': strip('toybox', 16, 32, 12, 190),
  'environment.computer': strip('computer', 16, 32, 12, 320),
  'environment.server': strip('server', 16, 48, 3, 260),
  'environment.amplifier': strip('amplifier', 16, 48, 3, 140),
  'environment.screens': strip('screens', 64, 48, 11, 240),
  'environment.scanner': strip('scanner', 32, 64, 14, 260),
  'environment.xray': strip('xray', 48, 48, 21, 230),
  'environment.labscreen': strip('labscreen', 32, 32, 5, 520),
  'environment.headscan': strip('headscan', 16, 48, 12, 190),
  // Shut, and then four pictures of it swinging open.
  'environment.exitdoor': strip('exitdoor', 16, 48, 5, 70),
  'environment.wallpiano': strip('wallpiano', 32, 32, 8, 170),
  'environment.camera': strip('camera', 16, 16, 10, 420),
  'environment.ghost': {
    assetId: 'environment.ghost.sheet',
    frames: Array.from({ length: 16 }, (_, i) => ({ x: i * 32, y: 64, width: 32, height: 32 })),
    frameDurationMs: 170,
  },
  // A still picture: the engine in its bay has to be drawn over the fire hall.
  'environment.enginebay': { assetId: 'prop.town.enginebay', frames: [{ x: 0, y: 0, width: 64, height: 80 }], frameDurationMs: 1000 },
  'environment.pigeon': {
    assetId: 'environment.pigeon.sheet',
    frames: [0, 0, 0, 1, 2, 3, 4, 5, 0, 0, 1, 2, 3, 4, 5].map(i => ({ x: i * 16, y: 0, width: 16, height: 16 })),
    frameDurationMs: 175,
  },
  'environment.fountain': {
    assetId: 'environment.fountain.sheet',
    frames: Array.from({ length: 8 }, (_, i) => ({ x: i * 32, y: 0, width: 32, height: 48 })),
    frameDurationMs: 130,
  },
  'environment.wall-candle': {
    assetId: 'environment.candle.wall.sheet',
    frames: [
      { x: 0, y: 0, width: 16, height: 32 },
      { x: 16, y: 0, width: 16, height: 32 },
      { x: 32, y: 0, width: 16, height: 32 },
    ],
    frameDurationMs: 100,
  },
};
