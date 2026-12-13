import type { AssetDefinition } from '../../assets/types';
import type { AssetRegistry } from '../../assets/registry';
import { MAX_TEXTURE_DECODED_RGBA_BYTES } from '../../assets/validation/manifest';
import { textureSourceFor } from '../../assets/textureSources';
import type { WorldMap } from '../../contracts/world-map';
import { resolveActiveTextureImage } from './activeTextureImages';

export interface MapTextureRequest {
  readonly requestedId: string;
  readonly definition: AssetDefinition;
  readonly cacheKey: string;
}

export interface MapTextureSheet {
  readonly cacheKey: string;
  readonly packId: string;
  readonly representativeAssetId: string;
  readonly definition: AssetDefinition;
  readonly source: number;
}

export interface MapTextureCatalog {
  readonly requests: readonly MapTextureRequest[];
  readonly sheets: readonly MapTextureSheet[];
}

export interface MapTextureValue<TImage> {
  readonly definition: AssetDefinition | undefined;
  readonly image: TImage | null;
}

/** Resolve unique map asset requests through the selected provider and static texture table. */
export function createMapTextureCatalog(
  map: WorldMap,
  packId: string,
  registry: AssetRegistry,
  baseTexturePaths: ReadonlySet<string>,
): MapTextureCatalog {
  const requestedIds = getRequestedMapAssetIds(map);
  const requests: MapTextureRequest[] = [];
  const sheets = new Map<string, MapTextureSheet>();

  for (const requestedId of requestedIds) {
    const definition = registry.resolve(requestedId).definition;
    if (!definition) continue;

    const source = textureSourceFor(packId, definition.id);
    if (source === undefined) continue;

    const cacheKey = `${packId}:${definition.texturePath}`;
    requests.push({ requestedId, definition, cacheKey });

    const estimatedDecodedBytes = definition.dimensions.width * definition.dimensions.height * 4;
    if (baseTexturePaths.has(definition.texturePath)
      || estimatedDecodedBytes > MAX_TEXTURE_DECODED_RGBA_BYTES
      || sheets.has(cacheKey)) {
      continue;
    }

    sheets.set(cacheKey, {
      cacheKey,
      packId,
      representativeAssetId: definition.id,
      definition,
      source,
    });
  }

  return { requests, sheets: [...sheets.values()] };
}

/** Add textures under the original IDs used by Tiled, including fallback aliases. */
export function addMapTextureAliases<TImage>(
  baseTextures: ReadonlyMap<string, MapTextureValue<TImage>>,
  requests: readonly MapTextureRequest[],
  activeImages: ReadonlyMap<string, TImage>,
  getReusableImage: (cacheKey: string) => TImage | undefined,
): ReadonlyMap<string, MapTextureValue<TImage>> {
  const textures = new Map(baseTextures);
  const baseTexturesByPath = new Map(
    [...baseTextures.values()].flatMap((texture) => texture.definition
      ? [[texture.definition.texturePath, texture] as const]
      : []),
  );

  for (const { requestedId, definition, cacheKey } of requests) {
    const baseTexture = baseTextures.get(definition.id) ?? baseTexturesByPath.get(definition.texturePath);
    const estimatedDecodedBytes = definition.dimensions.width * definition.dimensions.height * 4;
    const withinDecodeLimit = estimatedDecodedBytes <= MAX_TEXTURE_DECODED_RGBA_BYTES;
    const image = withinDecodeLimit
      ? baseTexture?.image ?? resolveActiveTextureImage(cacheKey, activeImages, getReusableImage) ?? null
      : null;

    textures.set(requestedId, { definition, image });
  }

  return textures;
}

function getRequestedMapAssetIds(map: WorldMap): readonly string[] {
  const requestedIds = new Set<string>();
  for (const layer of map.layers) {
    if (layer.kind === 'tile') {
      for (const cell of layer.cells) {
        if (cell) requestedIds.add(cell.assetId);
      }
      continue;
    }

    for (const object of layer.objects) {
      if (object.geometry.kind === 'tile') requestedIds.add(object.geometry.assetId);
      const door = object.properties.doorAsset;
      if (typeof door === 'string') requestedIds.add(door);
    }
  }

  return [...requestedIds];
}
