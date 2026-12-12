import type {
  AnimationDefinition,
  AnimationDirection,
  AssetDefinition,
} from '../../assets/types';
import {
  selectAnimationFrame,
  type AnimationFrameSelection,
  type ResidentAnimationState,
} from './playback';

export interface AnimationTextureSheet {
  readonly cacheKey: string;
  readonly packId: string;
  readonly texturePath: string;
  /** A semantic frame ID that maps to this sheet in the static texture source table. */
  readonly representativeAssetId: string;
  readonly definition: AssetDefinition;
}

export interface ResolvedResidentAnimation {
  readonly selection: AnimationFrameSelection;
  readonly body: AssetDefinition;
  readonly layerDefinitions: ReadonlyMap<string, AssetDefinition>;
}

/**
 * Collect animation body and synchronized layer sheets once per pack-relative
 * texture path. Each semantic frame keeps its own definition and source frame.
 */
export function createAnimationTextureSheetCatalog(
  packId: string,
  animations: readonly AnimationDefinition[],
  resolveAsset: (assetId: string) => AssetDefinition | undefined,
  alreadyLoadedTexturePaths: ReadonlySet<string> = new Set<string>(),
): readonly AnimationTextureSheet[] {
  const sheets = new Map<string, AnimationTextureSheet>();
  for (const animation of animations) {
    const assetIds = [
      ...animation.frames,
      ...Object.values(animation.layerFrames ?? {}).flat(),
    ];
    for (const assetId of assetIds) {
      const definition = resolveAsset(assetId);
      if (!definition || definition.category !== 'character' || !definition.texturePath) continue;
      if (alreadyLoadedTexturePaths.has(definition.texturePath)) continue;
      const cacheKey = `${packId}:${definition.texturePath}`;
      if (sheets.has(cacheKey)) continue;
      sheets.set(cacheKey, {
        cacheKey,
        packId,
        texturePath: definition.texturePath,
        representativeAssetId: definition.id,
        definition,
      });
    }
  }
  return [...sheets.values()];
}

/** Resolve one visible Resident's selected body and synchronized layer frames. */
export function resolveResidentAnimationFrames(
  animations: readonly AnimationDefinition[],
  state: ResidentAnimationState,
  direction: AnimationDirection,
  elapsedMs: number,
  resolveAsset: (assetId: string) => AssetDefinition | undefined,
): ResolvedResidentAnimation | undefined {
  const selection = selectAnimationFrame(animations, state, direction, elapsedMs);
  if (!selection) return undefined;

  const body = resolveAsset(selection.assetId);
  if (!body || body.category !== 'character' || !body.layerOrder?.includes('body')) return undefined;

  const layerDefinitions = new Map<string, AssetDefinition>();
  for (const [layer, assetId] of Object.entries(selection.layerAssetIds)) {
    const definition = resolveAsset(assetId);
    if (
      definition?.category === 'character' &&
      definition.layerOrder?.includes(layer)
    ) {
      layerDefinitions.set(layer, definition);
    }
  }

  return { selection, body, layerDefinitions };
}

/**
 * Animation body and synchronized layers form one visual composition. Keep the
 * static composition visible until every selected animation sheet is ready.
 */
export function areResidentAnimationSheetsLoaded(
  resolvedAnimation: ResolvedResidentAnimation,
  isTexturePathLoaded: (texturePath: string) => boolean,
): boolean {
  return [resolvedAnimation.body, ...resolvedAnimation.layerDefinitions.values()]
    .every(({ texturePath }) => Boolean(texturePath) && isTexturePathLoaded(texturePath));
}
