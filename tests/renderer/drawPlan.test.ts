import { describe, expect, it } from '@jest/globals';
import type { ResidentRenderData } from '../../src/contracts/resident-rendering';
import type {
  TileTransform,
  WorldObject,
  WorldObjectLayer,
  WorldTileLayer,
} from '../../src/contracts/world-map';
import {
  createSceneDrawPlan,
  groupTransformedTileSprites,
  tileTextureCorners,
  type TransformedTileSprite,
} from '../../src/engine/renderer/drawPlan';

const noFlip: TileTransform = {
  flipHorizontal: false,
  flipVertical: false,
  flipDiagonal: false,
};

function tileLayer(
  id: number,
  name: string,
  order: number,
  visible = true,
): WorldTileLayer {
  return {
    kind: 'tile',
    id,
    name,
    order,
    visible,
    columns: 1,
    rows: 1,
    cells: [{ assetId: 'terrain.grass.default', ...noFlip }],
  };
}

function tileObject(id: number, order: number, x: number, y: number, height = 8): WorldObject {
  return {
    id,
    name: `Object ${id}`,
    className: 'prop',
    order,
    geometry: {
      kind: 'tile',
      x,
      y,
      width: 8,
      height,
      assetId: 'prop.bench.wood',
      transform: noFlip,
    },
    properties: {},
  };
}

function environmentAnimationObject(id: number, x: number, y: number): WorldObject {
  return {
    id,
    name: `Ambient animation ${id}`,
    className: 'environment-animation',
    order: id,
    geometry: { kind: 'rectangle', x, y, width: 16, height: 32 },
    properties: { animationId: 'environment.wall-candle' },
  };
}

function objectLayer(
  id: number,
  name: string,
  order: number,
  objects: readonly WorldObject[],
  visible = true,
): WorldObjectLayer {
  return { kind: 'object', id, name, order, visible, objects };
}

function resident(
  id: string,
  x: number,
  y: number,
  extras: Partial<Pick<ResidentRenderData, 'badgeLabel' | 'interactionEffect'>> = {},
): ResidentRenderData {
  return {
    id,
    appearanceId: `appearance-${id}`,
    appearance: {
      id: `appearance-${id}`,
      bodyAssetId: 'character.body.standard',
      topAssetId: 'character.top.casual',
      pantsAssetId: 'character.pants.jeans',
      footwearAssetId: 'character.footwear.sneakers',
    },
    position: { x, y },
    badgeLabel: extras.badgeLabel ?? `Fictional ${id}`,
    ...(extras.interactionEffect ? { interactionEffect: extras.interactionEffect } : {}),
  };
}

function transformedSprite(
  assetId: string,
  transform: TileTransform,
  x = 0,
): TransformedTileSprite {
  return {
    assetId,
    x,
    y: 0,
    scale: 1,
    source: { x: 0, y: 0, width: 16, height: 16 },
    transform,
  };
}

describe('createSceneDrawPlan', () => {
  it('keeps interleaved tile layers in Tiled order and excludes hidden layers', () => {
    const layers = [
      tileLayer(1, 'Ground', 0),
      objectLayer(2, 'Community objects', 1, [tileObject(1, 0, 10, 10)]),
      tileLayer(3, 'Paths', 2),
      tileLayer(4, 'Hidden decor', 3, false),
      objectLayer(5, 'Hidden objects', 4, [tileObject(2, 0, 10, 10)], false),
      tileLayer(6, 'upper FOREGROUND canopy', 5),
    ];

    const plan = createSceneDrawPlan(layers, []);

    expect(plan.tileLayers.map(({ id }) => id)).toEqual([1, 3]);
    expect(plan.foregroundTileLayers.map(({ id }) => id)).toEqual([6]);
    expect(plan.worldCommands.map((command) => command.stableId)).toEqual(['object-2-1']);
    expect(plan.foregroundObjects).toEqual([]);
  });

  it('sorts ordinary objects and residents by base Y with stable source and ID ties', () => {
    const layers = [
      objectLayer(20, 'Objects first', 1, [
        tileObject(5, 2, 10, 10, 10), // base Y 20
        tileObject(4, 1, 10, 10, 10), // same depth, earlier Tiled item
      ]),
      objectLayer(30, 'Objects second', 2, [
        tileObject(1, 0, 10, 15, 5), // base Y 20, later layer
      ]),
    ];
    const residents = [
      resident('zeta', 14, 20),
      resident('alpha', 14, 20),
      resident('above', 14, 19),
    ];

    const plan = createSceneDrawPlan(layers, residents);

    expect(plan.worldCommands.map((command) => command.stableId)).toEqual([
      'resident-above',
      'object-20-4',
      'object-20-5',
      'object-30-1',
      'resident-alpha',
      'resident-zeta',
    ]);
  });

  it('promotes foreground objects and tile layers above the ordinary depth stack', () => {
    const layers = [
      tileLayer(1, 'Ground', 0),
      objectLayer(2, 'World objects', 1, [tileObject(1, 0, 0, 0, 30)]),
      tileLayer(3, 'Foreground trees', 2),
      objectLayer(4, 'Foreground props', 3, [
        tileObject(5, 2, 0, 0, 20), // base Y 20
        tileObject(2, 0, 0, 0, 20), // equal depth, earlier object
      ]),
      tileLayer(5, 'Second foreground', 4),
    ];

    const plan = createSceneDrawPlan(layers, [resident('middle', 50, 10)]);

    expect(plan.tileLayers.map(({ id }) => id)).toEqual([1]);
    expect(plan.worldCommands.map((command) => command.stableId)).toEqual([
      'resident-middle',
      'object-2-1',
    ]);
    expect(plan.foregroundTileLayers.map(({ id }) => id)).toEqual([3, 5]);
    expect(plan.foregroundObjects.map((command) => command.stableId)).toEqual([
      'object-4-2',
      'object-4-5',
    ]);
  });

  it('keeps visible badge and focus data in the plan and culls off-screen content', () => {
    const layers = [
      objectLayer(1, 'Objects', 0, [
        tileObject(1, 0, 20, 20),
        tileObject(2, 1, 150, 150),
      ]),
    ];
    const residents = [
      resident('visible', 40, 40, { badgeLabel: 'Fictional Library', interactionEffect: 'focused' }),
      resident('offscreen', 150, 150),
    ];

    const plan = createSceneDrawPlan(layers, residents, {
      left: 0,
      top: 0,
      right: 100,
      bottom: 100,
    });

    expect(plan.worldCommands.map((command) => command.stableId)).toEqual([
      'object-1-1',
      'resident-visible',
    ]);
    const residentCommand = plan.worldCommands.find((command) => command.kind === 'resident');
    expect(residentCommand).toMatchObject({
      kind: 'resident',
      resident: {
        id: 'visible',
        badgeLabel: 'Fictional Library',
        interactionEffect: 'focused',
      },
    });
  });

  it('depth-sorts supported environment-animation rectangles and culls off-screen instances', () => {
    const layers = [objectLayer(9, 'Ambient decorations', 2, [
      environmentAnimationObject(1, 12, 8),
      environmentAnimationObject(2, 180, 180),
      {
        ...environmentAnimationObject(3, 20, 20),
        className: 'unsupported-decoration',
      },
    ])];

    const plan = createSceneDrawPlan(layers, [], { left: 0, top: 0, right: 100, bottom: 100 });

    expect(plan.worldCommands.map((command) => command.kind === 'object' ? command.object.id : command.resident.id))
      .toEqual([1]);
  });
});

describe('Tiled tile transforms', () => {
  it.each([
    {
      name: 'no flips',
      transform: { flipHorizontal: false, flipVertical: false, flipDiagonal: false },
      corners: [[0, 0], [1, 0], [1, 1], [0, 1]],
    },
    {
      name: 'horizontal flip',
      transform: { flipHorizontal: true, flipVertical: false, flipDiagonal: false },
      corners: [[1, 0], [0, 0], [0, 1], [1, 1]],
    },
    {
      name: 'vertical flip',
      transform: { flipHorizontal: false, flipVertical: true, flipDiagonal: false },
      corners: [[0, 1], [1, 1], [1, 0], [0, 0]],
    },
    {
      name: 'horizontal and vertical flips',
      transform: { flipHorizontal: true, flipVertical: true, flipDiagonal: false },
      corners: [[1, 1], [0, 1], [0, 0], [1, 0]],
    },
    {
      name: 'diagonal flip',
      transform: { flipHorizontal: false, flipVertical: false, flipDiagonal: true },
      corners: [[0, 0], [0, 1], [1, 1], [1, 0]],
    },
    {
      name: 'diagonal and horizontal flips',
      transform: { flipHorizontal: true, flipVertical: false, flipDiagonal: true },
      corners: [[0, 1], [0, 0], [1, 0], [1, 1]],
    },
    {
      name: 'diagonal and vertical flips',
      transform: { flipHorizontal: false, flipVertical: true, flipDiagonal: true },
      corners: [[1, 0], [1, 1], [0, 1], [0, 0]],
    },
    {
      name: 'diagonal, horizontal, and vertical flips',
      transform: { flipHorizontal: true, flipVertical: true, flipDiagonal: true },
      corners: [[1, 1], [1, 0], [0, 0], [0, 1]],
    },
  ])('maps destination corners correctly for $name', ({ transform, corners }) => {
    expect(tileTextureCorners(transform)).toEqual(corners);
  });

  it('batches flipped cells by asset and transform rather than cell count', () => {
    const transforms: readonly TileTransform[] = [
      { flipHorizontal: false, flipVertical: false, flipDiagonal: true },
      { flipHorizontal: true, flipVertical: false, flipDiagonal: true },
      { flipHorizontal: false, flipVertical: true, flipDiagonal: true },
      { flipHorizontal: true, flipVertical: true, flipDiagonal: true },
    ];
    const sprites = [
      ...Array.from({ length: 200 }, (_, index) => transformedSprite('terrain.grass.default', transforms[0], index * 16)),
      ...transforms.slice(1).map((transform) => transformedSprite('terrain.grass.default', transform)),
      transformedSprite('terrain.path.stone', transforms[0]),
    ];

    const batches = groupTransformedTileSprites(sprites);

    expect(batches).toHaveLength(5);
    expect(batches.find((batch) => batch.assetId === 'terrain.grass.default' && batch.transform === transforms[0])?.sprites)
      .toHaveLength(200);
    expect(batches.reduce((cellCount, batch) => cellCount + batch.sprites.length, 0)).toBe(sprites.length);
  });
});
