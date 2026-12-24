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
