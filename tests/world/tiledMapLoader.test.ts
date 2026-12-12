import { describe, expect, it } from '@jest/globals';
import communityFixture from '../../assets/maps/community.json';
import { loadTiledMap, TiledMapLoadError } from '../../src/engine/world/tiledMapLoader';
import type { WorldMap, WorldObjectLayer, WorldTileLayer } from '../../src/contracts/world-map';

function validMap(): any {
  return {
    orientation: 'orthogonal',
    infinite: false,
    name: 'test-map',
    width: 1,
    height: 1,
    tilewidth: 16,
    tileheight: 16,
    layers: [
      {
        id: 1,
        name: 'Ground',
        type: 'tilelayer',
        width: 1,
        height: 1,
        data: [1],
      },
    ],
    tilesets: [
      {
        firstgid: 1,
        name: 'terrain',
        tilewidth: 16,
        tileheight: 16,
        tilecount: 1,
        tiles: [
          {
            id: 0,
            properties: [{ name: 'assetId', type: 'string', value: 'terrain.grass.default' }],
          },
        ],
      },
    ],
  };
}

function tileLayer(layer: WorldMap['layers'][number]): WorldTileLayer {
  if (layer.kind !== 'tile') throw new Error(`Expected a tile layer, received ${layer.kind}.`);
  return layer;
}

function objectLayer(layer: WorldMap['layers'][number]): WorldObjectLayer {
  if (layer.kind !== 'object') throw new Error(`Expected an object layer, received ${layer.kind}.`);
  return layer;
}

function expectLoadError(input: unknown, expectedPath: string): void {
  let thrown: unknown;
  try {
    loadTiledMap(input);
  } catch (error) {
    thrown = error;
  }

  expect(thrown).toBeInstanceOf(TiledMapLoadError);
  expect((thrown as TiledMapLoadError | undefined)?.path).toBe(expectedPath);
}

describe('loadTiledMap', () => {
  it('normalizes the community fixture dimensions, bounds, layer order, and semantic IDs', () => {
    const map = loadTiledMap(communityFixture);

    expect(map).toMatchObject({
      id: 'community-placeholder',
      columns: 20,
      rows: 40,
      tileSize: { x: 16, y: 16 },
      bounds: { x: 0, y: 0, width: 320, height: 640 },
    });
    expect(map.layers.map((layer) => layer.name)).toEqual([
      'Ground',
      'Paths and plaza',
      'Zones and markers',
      'Community objects',
      'Foreground',
    ]);
    expect(map.layers.map((layer) => layer.order)).toEqual([0, 1, 2, 3, 4]);

    const ground = tileLayer(map.layers[0]);
    const paths = tileLayer(map.layers[1]);
    expect(ground.cells[0]?.assetId).toBe('terrain.grass.default');
    expect(paths.cells[0]).toBeNull();
    expect(paths.cells[9]?.assetId).toBe('terrain.path.stone');
  });

  it('resolves GIDs using the matching multi-tileset firstgid range', () => {
    const input = validMap();
    input.width = 2;
    input.layers[0].width = 2;
    input.layers[0].data = [2, 10];
    input.tilesets = [
      {
        firstgid: 1,
        name: 'terrain',
        tilewidth: 16,
        tileheight: 16,
        tilecount: 2,
        tiles: [
          { id: 0, properties: [{ name: 'assetId', type: 'string', value: 'terrain.grass.default' }] },
          { id: 1, properties: [{ name: 'assetId', type: 'string', value: 'terrain.path.stone' }] },
        ],
      },
      {
        firstgid: 10,
        name: 'buildings',
        tilewidth: 16,
        tileheight: 16,
        tilecount: 1,
        tiles: [
          { id: 0, properties: [{ name: 'assetId', type: 'string', value: 'building.house.small' }] },
        ],
      },
    ];

    const map = loadTiledMap(input);

    expect(tileLayer(map.layers[0]).cells.map((cell) => cell?.assetId)).toEqual([
      'terrain.path.stone',
      'building.house.small',
    ]);
  });

  it('normalizes horizontal, vertical, and diagonal GID flags', () => {
    const input = validMap();
    input.width = 3;
    input.layers[0].width = 3;
    input.layers[0].data = [0x80000001, 0x40000001, 0x20000001];

    const cells = tileLayer(loadTiledMap(input).layers[0]).cells;

    expect(cells).toEqual([
      { assetId: 'terrain.grass.default', flipHorizontal: true, flipVertical: false, flipDiagonal: false },
      { assetId: 'terrain.grass.default', flipHorizontal: false, flipVertical: true, flipDiagonal: false },
      { assetId: 'terrain.grass.default', flipHorizontal: false, flipVertical: false, flipDiagonal: true },
    ]);
  });

  it('preserves ordered object layers and typed custom properties', () => {
    const map = loadTiledMap(communityFixture);
    const zones = objectLayer(map.layers[2]);

    expect(zones.objects.map((object) => object.name)).toEqual([
      'Central plaza',
      'North residential row',
      'South family courtyard',
      'Main path',
      'Resident spawn',
      'North home entrance',
      'South home entrance',
      'North house footprint',
      'South house footprint',
    ]);
    expect(zones.objects.map((object) => object.order)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(zones.objects[0].properties).toEqual({ role: 'walkable', zone: 'plaza', walkable: true });
    expect(zones.objects[4].geometry).toEqual({ kind: 'point', x: 160, y: 320 });
  });

  it('normalizes tile-object coordinates to top-left geometry', () => {
    const map = loadTiledMap(communityFixture);
    const communityObjects = objectLayer(map.layers[3]);

    expect(communityObjects.objects[0].geometry).toEqual({
      kind: 'tile',
      x: 24,
      y: 28,
      width: 48,
      height: 48,
      assetId: 'building.house.small',
      transform: { flipHorizontal: false, flipVertical: false, flipDiagonal: false },
    });
  });

  it('rejects invalid map and tile-layer dimensions', () => {
    const invalidMapDimensions = validMap();
    invalidMapDimensions.width = 0;
    expectLoadError(invalidMapDimensions, '$.width');

    const invalidLayerDimensions = validMap();
    invalidLayerDimensions.layers[0].height = 2;
    expectLoadError(invalidLayerDimensions, '$.layers[0]');
  });

  it('rejects malformed tile data and unmapped GIDs', () => {
    const wrongDataLength = validMap();
    wrongDataLength.layers[0].data = [];
    expectLoadError(wrongDataLength, '$.layers[0].data');

    const unmappedGid = validMap();
    unmappedGid.layers[0].data = [99];
    expectLoadError(unmappedGid, '$.layers[0].data[0]');
  });

  it('rejects non-orthogonal and infinite maps', () => {
    const nonOrthogonal = validMap();
    nonOrthogonal.orientation = 'isometric';
    expectLoadError(nonOrthogonal, '$.orientation');

    const infinite = validMap();
    infinite.infinite = true;
    expectLoadError(infinite, '$.infinite');

    const chunked = validMap();
    chunked.layers[0].chunks = [];
    expectLoadError(chunked, '$.layers[0].chunks');
  });

  it('rejects external TSX tilesets', () => {
    const input = validMap();
    input.tilesets[0].source = 'terrain.tsx';

    expectLoadError(input, '$.tilesets[0].source');
  });

  it('rejects base64 and compressed tile-layer data', () => {
    const base64 = validMap();
    base64.layers[0].encoding = 'base64';
    expectLoadError(base64, '$.layers[0].encoding');

    const compressed = validMap();
    compressed.layers[0].compression = 'zlib';
    expectLoadError(compressed, '$.layers[0].compression');
  });

  it('rejects unsupported custom property types', () => {
    const input = validMap();
    input.layers = [
      {
        id: 2,
        name: 'Markers',
        type: 'objectgroup',
        objects: [
          {
            id: 1,
            name: 'Marker',
            x: 4,
            y: 5,
            point: true,
            properties: [{ name: 'color', type: 'color', value: '#ffffff' }],
          },
        ],
      },
    ];

    expectLoadError(input, '$.layers[0].objects[0].properties[0].type');
  });

  it('rejects unsupported object geometry', () => {
    const input = validMap();
    input.layers = [
      {
        id: 2,
        name: 'Shapes',
        type: 'objectgroup',
        objects: [{ id: 1, name: 'Ellipse', x: 4, y: 5, width: 8, height: 8, ellipse: true }],
      },
    ];

    expectLoadError(input, '$.layers[0].objects[0]');
  });
});
