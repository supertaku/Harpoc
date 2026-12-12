import type { ResolvedResidentAnimation } from '../animation/residentAnimationFrames';
import type { CharacterLayer } from '../../assets/rendering/placement';
import type { AssetDefinition } from '../../assets/types';

const BUILT_IN_LAYER_ASSETS: Readonly<Record<string, string>> = {
  body: 'character.body.standard',
  top: 'character.top.casual',
  pants: 'character.pants.jeans',
  footwear: 'character.footwear.sneakers',
};

/** Apply animation frames only to the built-in assets they were authored for. */
export function applyMatchingAnimationLayers(
  layers: readonly CharacterLayer[],
  animation: ResolvedResidentAnimation | undefined,
): readonly CharacterLayer[] {
  const selectedBody = layers.find(({ layer }) => layer === 'body');
  if (!selectedBody) return [];
  if (!animation) return layers;

  const [, state, direction] = animation.selection.animationId.split('.');
  if ((state === 'idle' || state === 'walk')
    && (direction === 'north' || direction === 'east' || direction === 'south' || direction === 'west')) {
    const frames = layers.map((selected) => selected.definition.animationFrames?.[state]?.[direction]);
    if (frames.some((frameList) => frameList !== undefined)) {
      if (frames.some((frameList) => !frameList || !frameList[animation.selection.frameIndex])) return layers;
      return layers.map((selected, index) => ({
        ...selected,
        definition: {
          ...selected.definition,
          frame: frames[index]![animation.selection.frameIndex],
        },
      }));
    }
  }

  const animationDefinitions = new Map<string, AssetDefinition>([
    ['body', animation.body],
    ...animation.layerDefinitions,
  ]);
  const hasMissingBuiltInFrame = layers.some(({ layer, definition }) =>
    definition.id === BUILT_IN_LAYER_ASSETS[layer] && !animationDefinitions.has(layer));
  if (hasMissingBuiltInFrame) return layers;

  return layers.map((selected) => {
    if (selected.definition.id !== BUILT_IN_LAYER_ASSETS[selected.layer]) return selected;

    const animatedDefinition = animationDefinitions.get(selected.layer);
    return animatedDefinition
      ? { ...selected, definition: animatedDefinition }
      : selected;
  });
}
