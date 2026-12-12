import type { Appearance } from '../../contracts/appearance';
import type { AssetDefinition, AssetManifest } from '../types';

const legacyCoreLayers = ['top', 'pants', 'footwear'] as const;
const premiumCoreLayers = ['eyes', 'outfit'] as const;
const optionalHairLayers = new Set(['hair', 'front-hair', 'back-hair']);

export type CharacterCoreLayer = typeof legacyCoreLayers[number] | typeof premiumCoreLayers[number];

/** The supplied generator has complete outfits; the original packs have three separate clothing layers. */
export function characterCoreLayers(body: AssetDefinition): readonly CharacterCoreLayer[] {
  return premiumCoreLayers.every((layer) => body.layerOrder?.includes(layer))
    ? premiumCoreLayers
    : legacyCoreLayers;
}

export function isCharacterBodyDefinition(asset: AssetDefinition | undefined): asset is AssetDefinition {
  return asset !== undefined
    && asset.category === 'character'
    && typeof asset.bodyType === 'string'
    && asset.bodyType.length > 0
    && asset.layerOrder?.includes('body') === true
    && characterCoreLayers(asset).every((layer) => asset.layerOrder?.includes(layer));
}

function layerFor(asset: AssetDefinition | undefined): string | undefined {
  return asset?.layerOrder?.length === 1 ? asset.layerOrder[0] : undefined;
}

function compatibleBodyTypes(manifest: AssetManifest): ReadonlySet<string> {
  const assets = new Map(manifest.assets.map((asset) => [asset.id, asset]));
  return new Set((manifest.characterCombinations ?? [])
    .map(({ bodyAssetId }) => assets.get(bodyAssetId)?.bodyType)
    .filter((bodyType): bodyType is string => bodyType !== undefined));
}

/** Return catalog bodies for which the active manifest declares a safe core outfit. */
export function getCharacterBodyOptions(manifest: AssetManifest): readonly AssetDefinition[] {
  const compatibleTypes = compatibleBodyTypes(manifest);
  const exactCombinationIds = new Set((manifest.characterCombinations ?? []).map(({ bodyAssetId }) => bodyAssetId));
  const variantIds = new Set(manifest.assets.flatMap((asset) => Object.values(asset.paletteVariants ?? {})));
  return manifest.assets.filter((asset) =>
    isCharacterBodyDefinition(asset)
    && !variantIds.has(asset.id)
    && (exactCombinationIds.has(asset.id) || compatibleTypes.has(asset.bodyType ?? ''))
    && safeCombinationForBody(manifest, asset) !== undefined);
}

export function getAppearanceLayerOptions(
  manifest: AssetManifest,
  layer: string,
  bodyType: string | undefined,
  requireDeclaredCompatibility: boolean,
): readonly AssetDefinition[] {
  const variantIds = new Set(manifest.assets.flatMap((asset) => Object.values(asset.paletteVariants ?? {})));
  return manifest.assets.filter((asset) => {
    if (
      asset.category !== 'character'
      || variantIds.has(asset.id)
      || layerFor(asset) !== layer
    ) return false;
    if (asset.compatibleBodyTypes === undefined) return !requireDeclaredCompatibility;
    return bodyType === undefined || asset.compatibleBodyTypes.includes(bodyType);
  });
}

export function getHairOptions(manifest: AssetManifest, bodyType: string | undefined): readonly AssetDefinition[] {
  const variantIds = new Set(manifest.assets.flatMap((asset) => Object.values(asset.paletteVariants ?? {})));
  return manifest.assets.filter((asset) => {
    const layer = layerFor(asset);
    if (
      asset.category !== 'character'
      || variantIds.has(asset.id)
      || !layer
      || !(optionalHairLayers.has(layer) || layer.startsWith('hair-'))
    ) return false;
    return asset.compatibleBodyTypes === undefined || bodyType === undefined || asset.compatibleBodyTypes.includes(bodyType);
  });
}

function safeCombinationForBody(
  manifest: AssetManifest,
  body: AssetDefinition,
): ReadonlyMap<string, AssetDefinition> | undefined {
  const assets = new Map(manifest.assets.map((asset) => [asset.id, asset]));
  const coreLayers = characterCoreLayers(body);
  for (const combination of manifest.characterCombinations ?? []) {
    const combinationBody = assets.get(combination.bodyAssetId);
    if (!isCharacterBodyDefinition(combinationBody)
      || (combinationBody.id !== body.id && combinationBody.bodyType !== body.bodyType)
      || characterCoreLayers(combinationBody).length !== coreLayers.length
      || characterCoreLayers(combinationBody).some((layer) => !coreLayers.includes(layer))) continue;

    const core = new Map<string, AssetDefinition>();
    let valid = true;
    for (const assetId of combination.outfitAssetIds) {
      const asset = assets.get(assetId);
      const layer = layerFor(asset);
      if (
        !asset
        || asset.category !== 'character'
        || !layer
        || !coreLayers.includes(layer as CharacterCoreLayer)
        || !body.layerOrder?.includes(layer)
        || !asset.compatibleBodyTypes?.includes(body.bodyType ?? '')
        || core.has(layer)
      ) {
        valid = false;
        break;
      }
      core.set(layer, asset);
    }
    if (valid && coreLayers.every((layer) => core.has(layer))) return core;
  }
  return undefined;
}

export function getDefaultCharacterPartAssetId(
  manifest: AssetManifest,
  body: AssetDefinition,
  layer: CharacterCoreLayer,
): string | undefined {
  return safeCombinationForBody(manifest, body)?.get(layer)?.id;
}

function mapCoreLayerToAppearance(
  appearance: Appearance,
  layer: CharacterCoreLayer,
  assetId: string | undefined,
): Appearance {
  if (!assetId) return appearance;
  switch (layer) {
    case 'eyes': return { ...appearance, eyeAssetId: assetId };
    case 'outfit': return { ...appearance, outfitAssetId: assetId };
    case 'top': return { ...appearance, topAssetId: assetId };
    case 'pants': return { ...appearance, pantsAssetId: assetId };
    case 'footwear': return { ...appearance, footwearAssetId: assetId };
  }
}

/** Reset supported choices to the first compatible combination without changing the Appearance identity. */
export function resetCharacterAppearance(manifest: AssetManifest, current: Appearance): Appearance {
  const body = getCharacterBodyOptions(manifest)[0];
  if (!body) return current;
  let result: Appearance = {
    ...current,
    bodyAssetId: body.id,
    hairAssetIds: [],
    accessoryAssetIds: [],
    paletteSelections: {},
  };
  for (const layer of characterCoreLayers(body)) {
    result = mapCoreLayerToAppearance(result, layer, getDefaultCharacterPartAssetId(manifest, body, layer));
  }
  return result;
}

function pick<T>(values: readonly T[], random: () => number): T | undefined {
  if (values.length === 0) return undefined;
  const sample = random();
  const index = Number.isFinite(sample)
    ? Math.min(values.length - 1, Math.max(0, Math.floor(sample * values.length)))
    : 0;
  return values[index];
}

/** Randomize only to catalog parts compatible with the chosen body; absent optional parts remain empty. */
export function randomizeCharacterAppearance(
  manifest: AssetManifest,
  current: Appearance,
  random: () => number = Math.random,
): Appearance {
  const bodies = getCharacterBodyOptions(manifest);
  const body = pick(bodies, random);
  if (!body) return current;

  let result: Appearance = {
    ...current,
    bodyAssetId: body.id,
    hairAssetIds: [],
    accessoryAssetIds: [],
    paletteSelections: {},
  };
  for (const layer of characterCoreLayers(body)) {
    const options = getAppearanceLayerOptions(manifest, layer, body.bodyType, true);
    const selected = pick(options, random)?.id ?? getDefaultCharacterPartAssetId(manifest, body, layer);
    result = mapCoreLayerToAppearance(result, layer, selected);
  }

  const hair = pick(getHairOptions(manifest, body.bodyType), random);
  if (hair) result = { ...result, hairAssetIds: [hair.id] };

  const accessoryLayers = body.layerOrder?.includes('accessory')
    ? ['accessory']
    : ['glasses', 'earrings'];
  const selectedAccessories = accessoryLayers.flatMap((layer) => {
    const selected = pick(getAppearanceLayerOptions(manifest, layer, body.bodyType, false), random);
    return selected ? [selected.id] : [];
  });
  result = { ...result, accessoryAssetIds: selectedAccessories };
  return result;
}
