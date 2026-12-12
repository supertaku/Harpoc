import type { Appearance } from '../../contracts/appearance';
import type { AppearanceId } from '../../contracts/world';
import type { AssetDefinition, AssetManifest, CharacterCombination } from '../types';
import { characterCoreLayers, isCharacterBodyDefinition } from './characterCatalog';

export type AppearanceResolutionIssueCode =
  | 'missing_asset'
  | 'invalid_body'
  | 'incompatible_body'
  | 'invalid_layer'
  | 'duplicate_layer'
  | 'unsupported_palette'
  | 'missing_safe_fallback';

export interface AppearanceResolutionIssue {
  readonly code: AppearanceResolutionIssueCode;
  readonly assetId?: string;
  readonly layer?: string;
  readonly palette?: string;
  readonly message: string;
}

export interface ResolvedAppearanceLayer {
  readonly layer: string;
  readonly definition: AssetDefinition;
  readonly requestedAssetId?: string;
  readonly usedFallback: boolean;
  readonly selectedPalette?: string;
}

export interface AppearanceResolution {
  readonly appearanceId: AppearanceId;
  readonly providerId: string;
  readonly layers: readonly ResolvedAppearanceLayer[];
  readonly issues: readonly AppearanceResolutionIssue[];
}

interface SafeCombination {
  readonly combination: CharacterCombination;
  readonly body: AssetDefinition;
  readonly outfits: ReadonlyMap<string, AssetDefinition>;
}

interface SelectedAsset {
  readonly definition: AssetDefinition;
  readonly layer: string;
  readonly requestedAssetId?: string;
  readonly usedFallback: boolean;
}

const hairLayers = new Set(['hair', 'front-hair', 'back-hair']);

function singleLayer(definition: AssetDefinition | undefined): string | undefined {
  return definition?.layerOrder?.length === 1 ? definition.layerOrder[0] : undefined;
}

function isCompatible(definition: AssetDefinition, bodyType: string, requireDeclaration: boolean): boolean {
  const compatibleBodyTypes = definition.compatibleBodyTypes;
  if (compatibleBodyTypes === undefined) return !requireDeclaration;
  return compatibleBodyTypes.includes(bodyType);
}

function hasSamePaletteCompatibility(base: AssetDefinition, variant: AssetDefinition): boolean {
  const baseTypes = base.compatibleBodyTypes;
  const variantTypes = variant.compatibleBodyTypes;
  if (Array.isArray(baseTypes) && Array.isArray(variantTypes)) {
    return baseTypes.length === variantTypes.length && baseTypes.every((bodyType) => variantTypes.includes(bodyType));
  }
  return baseTypes === variantTypes;
}

function hasSameLayerOrder(base: AssetDefinition, variant: AssetDefinition): boolean {
  const baseLayers = base.layerOrder;
  const variantLayers = variant.layerOrder;
  return (
    baseLayers !== undefined &&
    variantLayers !== undefined &&
    baseLayers.length === variantLayers.length &&
    baseLayers.every((layer, index) => layer === variantLayers[index])
  );
}

function isSafeCombination(
  combination: CharacterCombination,
  assets: ReadonlyMap<string, AssetDefinition>,
): SafeCombination | undefined {
  const body = assets.get(combination.bodyAssetId);
  if (!isCharacterBodyDefinition(body)) return undefined;

  const coreParts = characterCoreLayers(body);
  const outfits = new Map<string, AssetDefinition>();
  for (const assetId of combination.outfitAssetIds) {
    const definition = assets.get(assetId);
    const layer = singleLayer(definition);
    if (
      !definition ||
      definition.category !== 'character' ||
      !layer ||
      !coreParts.some((corePart) => corePart === layer) ||
      !body.layerOrder?.includes(layer) ||
      !isCompatible(definition, body.bodyType ?? '', true) ||
      outfits.has(layer)
    ) {
      return undefined;
    }
    outfits.set(layer, definition);
  }

  if (!coreParts.every((part) => outfits.has(part))) return undefined;
  return { combination, body, outfits };
}

function isPartLayer(part: 'hair' | 'accessory', layer: string, body: AssetDefinition): boolean {
  if (!body.layerOrder?.includes(layer)) return false;
  if (part === 'hair') return hairLayers.has(layer) || layer.startsWith('hair-');
  return layer !== 'body'
    && !characterCoreLayers(body).some((corePart) => corePart === layer)
    && !hairLayers.has(layer)
    && !layer.startsWith('hair-');
}

/**
 * Resolves a complete, display-only appearance against the active provider's manifest.
 * Missing or incompatible body/outfit choices use a compatible declared character
 * combination; optional hair and accessory choices are safely omitted. If no
 * complete core fallback exists, the result is empty instead of drawing a partial character.
 * Result layers always follow the selected body's manifest layerOrder.
 */
export function resolveAppearance(
  appearance: Appearance,
  manifest: AssetManifest,
): AppearanceResolution {
  const assets = new Map(manifest.assets.map((definition) => [definition.id, definition]));
  const issues: AppearanceResolutionIssue[] = [];
  const combinations = (manifest.characterCombinations ?? [])
    .map((combination) => isSafeCombination(combination, assets))
    .filter((combination): combination is SafeCombination => combination !== undefined);
  const defaultCombination = combinations[0];

  const requestedBody = assets.get(appearance.bodyAssetId);
  let body: AssetDefinition | undefined = isCharacterBodyDefinition(requestedBody) ? requestedBody : defaultCombination?.body;
  let usedBodyFallback = requestedBody !== body;
  let selectedBodyPalette: string | undefined;

  if (!body) {
    const fallbackId = manifest.fallbacks.character ?? manifest.fallbacks.default;
    const categoryFallback = assets.get(fallbackId);
    const fallbackBody = isCharacterBodyDefinition(categoryFallback)
      ? categoryFallback
      : manifest.assets.find(isCharacterBodyDefinition);
    body = fallbackBody;
    usedBodyFallback = fallbackBody !== requestedBody;
  }

  if (!body) {
    issues.push({
      code: 'missing_safe_fallback',
      assetId: appearance.bodyAssetId,
      message: 'The active provider has no character body with a declared body type and required layers.',
    });
    return {
      appearanceId: appearance.id,
      providerId: manifest.pack.id,
      layers: [],
      issues,
    };
  }

  if (requestedBody !== body) {
    issues.push({
      code: requestedBody ? 'invalid_body' : 'missing_asset',
      assetId: appearance.bodyAssetId,
      message: `Body selection was replaced with the safe body ${body.id}.`,
    });
  }

  const requestedBodyPalette = appearance.paletteSelections?.[body.id];
  if (requestedBodyPalette) {
    const variantId = body.paletteVariants?.[requestedBodyPalette];
    const variant = variantId ? assets.get(variantId) : undefined;
    if (
      isCharacterBodyDefinition(variant) &&
      variant.bodyType === body.bodyType &&
      hasSameLayerOrder(body, variant) &&
      hasSamePaletteCompatibility(body, variant)
    ) {
      body = variant;
      selectedBodyPalette = requestedBodyPalette;
    } else {
      issues.push({
        code: 'unsupported_palette',
        assetId: body.id,
        layer: 'body',
        palette: requestedBodyPalette,
        message: `Palette ${requestedBodyPalette} is not available for ${body.id} in provider ${manifest.pack.id}; the base asset is retained.`,
      });
    }
  }

  const fallbackCombination = combinations.find(({ body: candidateBody }) =>
    candidateBody.id === body?.id || candidateBody.bodyType === body?.bodyType,
  );
  const coreParts = characterCoreLayers(body);
  const selectedOutfits = new Map<string, SelectedAsset>();
  let mustUseDefaultCombination = false;

  const requestedOutfits: Readonly<Record<string, string | undefined>> = {
    ...(coreParts.includes('eyes') ? { eyes: appearance.eyeAssetId } : {}),
    ...(coreParts.includes('outfit') ? { outfit: appearance.outfitAssetId } : {}),
    ...(coreParts.includes('top') ? { top: appearance.topAssetId } : {}),
    ...(coreParts.includes('pants') ? { pants: appearance.pantsAssetId } : {}),
    ...(coreParts.includes('footwear') ? { footwear: appearance.footwearAssetId } : {}),
  };

  for (const part of coreParts) {
    const requestedId = requestedOutfits[part];
    const definition = requestedId ? assets.get(requestedId) : undefined;
    const layer = singleLayer(definition);
    if (!requestedId) {
      const fallback = fallbackCombination?.outfits.get(part);
      if (fallback) {
        selectedOutfits.set(part, {
          definition: fallback,
          layer: part,
          usedFallback: true,
        });
        continue;
      }
    }
    const valid =
      definition?.category === 'character' &&
      layer === part &&
      body.layerOrder?.includes(part) === true &&
      isCompatible(definition, body.bodyType ?? '', true);

    if (valid && definition) {
      selectedOutfits.set(part, {
        definition,
        layer: part,
        requestedAssetId: requestedId,
        usedFallback: false,
      });
      continue;
    }

    const code: AppearanceResolutionIssueCode = !definition
      ? 'missing_asset'
      : definition.category === 'character' && layer === part && !isCompatible(definition, body.bodyType ?? '', true)
        ? 'incompatible_body'
        : 'invalid_layer';
    issues.push({
      code,
      assetId: requestedId,
      layer: part,
      message: `The ${part} selection was missing or invalid for body type ${body.bodyType}; a compatible fallback will be used.`,
    });

    const fallback = fallbackCombination?.outfits.get(part);
    if (fallback) {
      selectedOutfits.set(part, {
        definition: fallback,
        layer: part,
        requestedAssetId: requestedId,
        usedFallback: true,
      });
    } else {
      mustUseDefaultCombination = true;
      issues.push({
        code: 'missing_safe_fallback',
        assetId: requestedId,
        layer: part,
        message: `No ${part} fallback compatible with body type ${body.bodyType} is declared by this provider.`,
      });
    }
  }

  if (mustUseDefaultCombination && !defaultCombination) {
    issues.push({
      code: 'missing_safe_fallback',
      message: 'A complete body and outfit fallback is unavailable; no partial character will be drawn.',
    });
    return {
      appearanceId: appearance.id,
      providerId: manifest.pack.id,
      layers: [],
      issues,
    };
  }

  if (mustUseDefaultCombination && defaultCombination) {
    body = defaultCombination.body;
    usedBodyFallback = body.id !== requestedBody?.id;
    selectedBodyPalette = undefined;
    selectedOutfits.clear();
    for (const part of characterCoreLayers(body)) {
      const definition = defaultCombination.outfits.get(part);
      if (definition) {
        selectedOutfits.set(part, {
          definition,
          layer: part,
          requestedAssetId: requestedOutfits[part],
          usedFallback: definition.id !== requestedOutfits[part],
        });
      }
    }
  }

  const resolvedByLayer = new Map<string, ResolvedAppearanceLayer>();
  const bodyLayer: ResolvedAppearanceLayer = {
    layer: 'body',
    definition: body,
    requestedAssetId: appearance.bodyAssetId,
    usedFallback: usedBodyFallback || (requestedBodyPalette !== undefined && selectedBodyPalette === undefined),
    selectedPalette: selectedBodyPalette,
  };
  resolvedByLayer.set('body', bodyLayer);

  const addSelected = (selected: SelectedAsset, paletteAssetId?: string) => {
    if (resolvedByLayer.has(selected.layer)) {
      issues.push({
        code: 'duplicate_layer',
        assetId: selected.definition.id,
        layer: selected.layer,
        message: `Only one asset can occupy ${selected.layer}; the earlier asset is retained.`,
      });
      return;
    }

    let definition = selected.definition;
    let selectedPalette: string | undefined;
    const palette = paletteAssetId ? appearance.paletteSelections?.[paletteAssetId] : undefined;
    if (palette) {
      const variantId = definition.paletteVariants?.[palette];
      const variant = variantId ? assets.get(variantId) : undefined;
      const variantLayer = singleLayer(variant);
      if (
        variant?.category === 'character' &&
        variantLayer === selected.layer &&
        isCompatible(variant, body?.bodyType ?? '', false)
      ) {
        definition = variant;
        selectedPalette = palette;
      } else {
        issues.push({
          code: 'unsupported_palette',
          assetId: selected.definition.id,
          layer: selected.layer,
          palette,
          message: `Palette ${palette} is not available for ${selected.definition.id} in provider ${manifest.pack.id}; the base asset is retained.`,
        });
      }
    }

    resolvedByLayer.set(selected.layer, {
      layer: selected.layer,
      definition,
      requestedAssetId: selected.requestedAssetId,
      usedFallback: selected.usedFallback || (palette !== undefined && selectedPalette === undefined),
      selectedPalette,
    });
  };

  for (const part of characterCoreLayers(body)) {
    const selected = selectedOutfits.get(part);
    if (selected) addSelected(selected, selected.definition.id);
  }

  const addOptionalSelections = (part: 'hair' | 'accessory', assetIds: readonly string[] | undefined) => {
    for (const requestedId of assetIds ?? []) {
      const definition = assets.get(requestedId);
      const layer = singleLayer(definition);
      if (!definition) {
        issues.push({
          code: 'missing_asset',
          assetId: requestedId,
          message: `Optional ${part} selection is unavailable in provider ${manifest.pack.id} and was omitted.`,
        });
        continue;
      }
      if (
        definition.category !== 'character' ||
        !layer ||
        !isPartLayer(part, layer, body) ||
        !isCompatible(definition, body.bodyType ?? '', false)
      ) {
        const compatibilityFailure = layer !== undefined && !isCompatible(definition, body.bodyType ?? '', false);
        issues.push({
          code: compatibilityFailure ? 'incompatible_body' : 'invalid_layer',
          assetId: requestedId,
          layer,
          message: `Optional ${part} selection is incompatible with this body's layers and was omitted.`,
        });
        continue;
      }
      addSelected({ definition, layer, requestedAssetId: requestedId, usedFallback: false }, requestedId);
    }
  };

  addOptionalSelections('hair', appearance.hairAssetIds);
  addOptionalSelections('accessory', appearance.accessoryAssetIds);

  const order = body.layerOrder ?? [];
  const layers = [...resolvedByLayer.values()].sort((left, right) => {
    const leftRank = order.indexOf(left.layer);
    const rightRank = order.indexOf(right.layer);
    return leftRank - rightRank;
  });

  return {
    appearanceId: appearance.id,
    providerId: manifest.pack.id,
    layers,
    issues,
  };
}
