import { describe, expect, it } from '@jest/globals';
import { TextureCache } from '../../src/assets/textureCache';
import { AssetRegistry } from '../../src/assets/registry';
import { alternateAssetProvider, placeholderAssetProvider } from '../../src/assets/providers/builtInAssetProviders';
import type { AssetDefinition, AssetManifest, AssetProvider } from '../../src/assets/types';
import type { WorldMap, WorldObject, WorldObjectGeometry, WorldTileCell } from '../../src/contracts/world-map';
import { addMapTextureAliases, createMapTextureCatalog } from '../../src/engine/renderer/mapTextureCatalog';
import { retainActiveTextureImages, setActiveTextureImage } from '../../src/engine/renderer/activeTextureImages';

const FIXED_BASE_ASSET_IDS = [
  'terrain.grass.default',
  'terrain.path.stone',
  'building.house.small',
  'prop.tree.oak',
  'prop.bench.wood',
  'character.body.standard',
  'character.hair.short',
  'character.top.casual',
  'character.pants.jeans',
  'character.footwear.sneakers',
] as const;

const ACTIVE_MAP_TEXTURE_IDS = [
  'character.body.standard.palette.light',
  'character.body.standard.palette.medium',
  'character.body.standard.palette.deep',
  'character.body.round',
  'character.body.round.palette.light',
  'character.body.round.palette.medium',
  'character.body.round.palette.deep',
  'character.hair.short.palette.dark',
  'character.hair.short.palette.brown',
  'character.hair.short.palette.blonde',
  'character.hair.short.palette.red',
  'character.hair.curls',
  'character.hair.curls.palette.dark',
  'character.hair.curls.palette.brown',
  'character.hair.curls.palette.blonde',
  'character.hair.curls.palette.red',
  'character.top.casual.palette.rose',
  'character.top.casual.palette.blue',
  'character.top.casual.palette.mint',
  'character.top.sweater',
] as const;

const TILE_TRANSFORM = {
  flipHorizontal: false,
  flipVertical: false,
  flipDiagonal: false,
} as const;

function normalizedMap(
  requestedAssetIds: readonly (string | null)[] = [],
  objects: readonly WorldObject[] = [],
): WorldMap {
  const columns = Math.max(1, requestedAssetIds.length);
  const cells = Array.from({ length: columns }, (_, index): WorldTileCell | null => {
    const assetId = requestedAssetIds[index];
    return assetId === undefined || assetId === null
      ? null
      : { assetId, ...TILE_TRANSFORM };
  });

  return {
    id: 'map-texture-catalog-fixture',
    columns,
    rows: 1,
    tileSize: { x: 16, y: 16 },
    bounds: { x: 0, y: 0, width: columns * 16, height: 16 },
    layers: [
      { kind: 'tile', id: 1, name: 'Ground', order: 0, visible: true, columns, rows: 1, cells },
      { kind: 'object', id: 2, name: 'Props', order: 1, visible: true, objects },
    ],
  };
}

function worldObject(id: number, geometry: WorldObjectGeometry): WorldObject {
  return { id, name: `fixture-${id}`, className: 'prop', order: id, geometry, properties: {} };
}

function tileObject(id: number, assetId: string): WorldObject {
  return worldObject(id, {
    kind: 'tile', x: 0, y: 0, width: 16, height: 16, assetId, transform: TILE_TRANSFORM,
  });
}

function definitionFor(registry: AssetRegistry, id: string): AssetDefinition {
  const definition = registry.resolve(id).definition;
  if (!definition) throw new Error(`Expected the selected provider to resolve ${id}.`);
  return definition;
}

async function registryFor(provider: AssetProvider = placeholderAssetProvider): Promise<AssetRegistry> {
  const registry = new AssetRegistry();
  await registry.selectProvider(provider);
  return registry;
}

function fixedBaseTexturePaths(registry: AssetRegistry): ReadonlySet<string> {
  return new Set(FIXED_BASE_ASSET_IDS.map((id) => definitionFor(registry, id).texturePath));
}

describe('map texture catalog', () => {
  it('loads a mapped custom ID from tile cells and tile objects under its original map ID', async () => {
    const registry = await registryFor();
    const customDefinition = definitionFor(registry, 'character.body.round');
    const baseTexturePaths = fixedBaseTexturePaths(registry);
    const map = normalizedMap(
      [customDefinition.id, customDefinition.id, null],
      [
        tileObject(1, customDefinition.id),
        worldObject(2, { kind: 'point', x: 32, y: 0 }),
        worldObject(3, { kind: 'rectangle', x: 48, y: 0, width: 16, height: 16 }),
      ],
    );

    expect(baseTexturePaths.has(customDefinition.texturePath)).toBe(false);
    const catalog = createMapTextureCatalog(map, 'placeholder', registry, baseTexturePaths);

    expect(catalog.requests.map(({ requestedId }) => requestedId)).toEqual([customDefinition.id]);
    expect(catalog.sheets).toHaveLength(1);
    expect(catalog.sheets[0]).toMatchObject({
      packId: 'placeholder',
      representativeAssetId: customDefinition.id,
      definition: customDefinition,
      cacheKey: `placeholder:${customDefinition.texturePath}`,
    });

    const activeImages = setActiveTextureImage(new Map<string, string>(), catalog.sheets[0].cacheKey, 'decoded-custom-image');
    const textures = addMapTextureAliases(new Map(), catalog.requests, activeImages, () => undefined);
    const tileLayer = map.layers[0];
    if (tileLayer.kind !== 'tile') throw new Error('Expected the fixture to have a tile layer.');
    const tileCells = tileLayer.cells.filter((cell) => cell !== null);

    expect(tileCells).toHaveLength(2);
    expect(tileCells.every((cell) => textures.get(cell.assetId)?.image === 'decoded-custom-image')).toBe(true);
    const objectLayer = map.layers[1];
    if (objectLayer.kind !== 'object') throw new Error('Expected the fixture to have an object layer.');
    const tileObjectGeometry = objectLayer.objects[0].geometry;
    if (tileObjectGeometry.kind !== 'tile') throw new Error('Expected the fixture object to use tile geometry.');
    expect(textures.get(tileObjectGeometry.assetId)).toEqual({
      definition: customDefinition,
      image: 'decoded-custom-image',
    });
  });

  it('aliases category and default fallbacks under each original request while sharing one loader per path', async () => {
    const registry = await registryFor();
    const categoryFallbackId = 'building.house.missing';
    const directHouseId = 'building.house.small';
    const defaultFallbackId = 'unknown.feature.missing';
    const map = normalizedMap(
      [categoryFallbackId, directHouseId, categoryFallbackId, defaultFallbackId],
      [tileObject(1, categoryFallbackId)],
    );
    const categoryFallback = registry.resolve(categoryFallbackId);
    const defaultFallback = registry.resolve(defaultFallbackId);
    const catalog = createMapTextureCatalog(map, 'placeholder', registry, new Set());

    expect(categoryFallback.usedFallback).toBe(true);
    expect(categoryFallback.definition?.id).toBe(directHouseId);
    expect(defaultFallback.usedFallback).toBe(true);
    expect(defaultFallback.definition?.id).toBe('terrain.grass.default');
    expect(catalog.requests.map(({ requestedId }) => requestedId)).toEqual([
      categoryFallbackId,
      directHouseId,
      defaultFallbackId,
    ]);
    const houseCacheKey = `placeholder:${categoryFallback.definition?.texturePath}`;
    const grassCacheKey = `placeholder:${defaultFallback.definition?.texturePath}`;
    expect(catalog.sheets.filter(({ cacheKey }) => cacheKey === houseCacheKey)).toHaveLength(1);
    expect(catalog.sheets.filter(({ cacheKey }) => cacheKey === grassCacheKey)).toHaveLength(1);
    expect(catalog.sheets).toHaveLength(2);

    let activeImages: ReadonlyMap<string, string> = new Map();
    for (const [index, sheet] of catalog.sheets.entries()) {
      activeImages = setActiveTextureImage(activeImages, sheet.cacheKey, `decoded-sheet-${index}`);
    }
    const textures = addMapTextureAliases(new Map(), catalog.requests, activeImages, () => undefined);
    const houseImage = textures.get(categoryFallbackId)?.image;

    expect(textures.get(categoryFallbackId)?.definition?.id).toBe(directHouseId);
    expect(textures.get(directHouseId)?.definition?.id).toBe(directHouseId);
    expect(houseImage).toBeDefined();
    expect(textures.get(directHouseId)?.image).toBe(houseImage);
    expect(textures.get(defaultFallbackId)?.definition?.id).toBe('terrain.grass.default');
    expect(textures.get(defaultFallbackId)?.image).toBe(activeImages.get(grassCacheKey));
  });

  it('skips empty geometry, unresolved definitions, and definitions without a registered source', async () => {
    const registry = await registryFor();
    const emptyGeometryMap = normalizedMap([], [
      worldObject(1, { kind: 'point', x: 0, y: 0 }),
      worldObject(2, { kind: 'rectangle', x: 16, y: 0, width: 16, height: 16 }),
    ]);
    const emptyCatalog = createMapTextureCatalog(
      emptyGeometryMap,
      'placeholder',
      registry,
      fixedBaseTexturePaths(registry),
    );

    expect(emptyCatalog).toEqual({ requests: [], sheets: [] });

    const manifest = await placeholderAssetProvider.loadManifest();
    const customDefinition = manifest.assets.find(({ id }) => id === 'character.body.round');
    if (!customDefinition) throw new Error('Missing custom mapped asset fixture.');
    const noSourceProvider: AssetProvider = {
      id: 'unmapped-pack',
      loadManifest: async (): Promise<AssetManifest> => ({
        ...manifest,
        pack: { ...manifest.pack, id: 'unmapped-pack' },
      }),
      resolveAsset: (id) => id === customDefinition.id ? customDefinition : undefined,
    };
    const noSourceRegistry = await registryFor(noSourceProvider);
    const unresolvedId = 'building.house.missing';
    const sourceLessMap = normalizedMap([customDefinition.id, unresolvedId], [tileObject(1, customDefinition.id)]);
    const sourceLessCatalog = createMapTextureCatalog(sourceLessMap, noSourceProvider.id, noSourceRegistry, new Set());

    expect(noSourceRegistry.resolve(customDefinition.id).definition).toEqual(customDefinition);
    expect(noSourceRegistry.resolve(unresolvedId).definition).toBeUndefined();
    expect(sourceLessCatalog).toEqual({ requests: [], sheets: [] });
  });

  it('reuses loaded base textures for direct and fallback map IDs', async () => {
    const registry = await registryFor();
    const baseDefinition = definitionFor(registry, 'terrain.grass.default');
    const fallbackId = 'unknown.feature.missing';
    const cacheKey = `placeholder:${baseDefinition.texturePath}`;
    const map = normalizedMap([baseDefinition.id, fallbackId]);
    const baseTextures = new Map([[baseDefinition.id, { definition: baseDefinition, image: 'base-grass-image' }]]);
    const baseTexturePaths = fixedBaseTexturePaths(registry);
    const activeImages = setActiveTextureImage(new Map<string, string>(), cacheKey, 'wrong-active-image');
    const reuseCache = new TextureCache<string>(16);
    reuseCache.set(cacheKey, 'wrong-reusable-image');
    const catalog = createMapTextureCatalog(map, 'placeholder', registry, baseTexturePaths);

    expect(catalog.requests.map(({ requestedId }) => requestedId)).toEqual([baseDefinition.id, fallbackId]);
    expect(catalog.sheets).toEqual([]);
    const textures = addMapTextureAliases(
      baseTextures,
      catalog.requests,
      activeImages,
      (key) => reuseCache.get(key),
    );

    expect(textures.get(baseDefinition.id)?.image).toBe('base-grass-image');
    expect(textures.get(fallbackId)).toEqual({ definition: baseDefinition, image: 'base-grass-image' });
  });

  it('keeps more than 16 active map paths resolvable after LRU eviction', async () => {
    const registry = await registryFor();
    const map = normalizedMap(ACTIVE_MAP_TEXTURE_IDS);
    const catalog = createMapTextureCatalog(map, 'placeholder', registry, fixedBaseTexturePaths(registry));
    const reuseCache = new TextureCache<string>(16);
    const imagesByCacheKey = new Map<string, string>();
    let activeImages: ReadonlyMap<string, string> = new Map();

    expect(catalog.requests).toHaveLength(ACTIVE_MAP_TEXTURE_IDS.length);
    expect(catalog.sheets.length).toBeGreaterThan(16);
    for (const [index, sheet] of catalog.sheets.entries()) {
      const image = `decoded-map-image-${index}`;
      imagesByCacheKey.set(sheet.cacheKey, image);
      reuseCache.set(sheet.cacheKey, image);
      activeImages = setActiveTextureImage(activeImages, sheet.cacheKey, image);
    }

    expect(reuseCache.get(catalog.sheets[0].cacheKey)).toBeUndefined();
    const textures = addMapTextureAliases(
      new Map(),
      catalog.requests,
      activeImages,
      (key) => reuseCache.get(key),
    );

    for (const request of catalog.requests) {
      expect(textures.get(request.requestedId)).toEqual({
        definition: request.definition,
        image: imagesByCacheKey.get(request.cacheKey),
      });
    }
  });

  it('retains shared map paths across map changes and prunes old provider keys after a pack switch', async () => {
    const registry = await registryFor();
    const baseTexturePaths = fixedBaseTexturePaths(registry);
    const firstMap = normalizedMap(['character.body.round', 'character.hair.curls', 'character.top.sweater']);
    const firstCatalog = createMapTextureCatalog(firstMap, 'placeholder', registry, baseTexturePaths);
    let activeImages: ReadonlyMap<string, string> = new Map();
    for (const [index, sheet] of firstCatalog.sheets.entries()) {
      activeImages = setActiveTextureImage(activeImages, sheet.cacheKey, `placeholder-image-${index}`);
    }
    const roundKey = 'placeholder:textures/characters/body-round.png';
    const curlsKey = 'placeholder:textures/characters/hair-curls.png';
    const sweaterKey = 'placeholder:textures/characters/top-sweater.png';
    const curlsImage = activeImages.get(curlsKey);
    const sweaterImage = activeImages.get(sweaterKey);
    const changedMap = normalizedMap(['character.hair.curls', 'character.top.sweater', 'character.pants.shorts']);
    const changedMapCatalog = createMapTextureCatalog(changedMap, 'placeholder', registry, baseTexturePaths);

    activeImages = retainActiveTextureImages(
      activeImages,
      new Set(changedMapCatalog.sheets.map(({ cacheKey }) => cacheKey)),
    );

    expect(activeImages.has(roundKey)).toBe(false);
    expect(activeImages.get(curlsKey)).toBe(curlsImage);
    expect(activeImages.get(sweaterKey)).toBe(sweaterImage);
    expect(activeImages.size).toBe(2);

    await registry.selectProvider(alternateAssetProvider);
    const alternateCatalog = createMapTextureCatalog(
      changedMap,
      'alternate',
      registry,
      fixedBaseTexturePaths(registry),
    );
    const alternateKeys = new Set(alternateCatalog.sheets.map(({ cacheKey }) => cacheKey));
    activeImages = retainActiveTextureImages(activeImages, alternateKeys);

    expect(alternateKeys.has('alternate:textures/characters/hair-curls.png')).toBe(true);
    expect(activeImages.size).toBe(0);
  });
});
