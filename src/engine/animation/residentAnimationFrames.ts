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

export interface ResolvedResidentAnimation {
  readonly selection: AnimationFrameSelection;
  readonly body: AssetDefinition;
  readonly layerDefinitions: ReadonlyMap<string, AssetDefinition>;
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
