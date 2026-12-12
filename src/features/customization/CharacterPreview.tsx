import { useEffect, useMemo, useState } from 'react';
import { Atlas, Canvas, FilterMode, Skia, useImage, type SkImage } from '@shopify/react-native-skia';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Appearance } from '../../contracts/appearance';
import type { AnimationDirection, AssetDefinition, AssetManifest } from '../../assets/types';
import { resolveAppearance } from '../../assets/customization/resolveAppearance';
import { assetFrame, placeAsset, placeCharacterLayer, type CharacterLayer } from '../../assets/rendering/placement';
import { textureSourceFor } from '../../assets/textureSources';
import { MAX_TEXTURE_DECODED_RGBA_BYTES } from '../../assets/validation/manifest';
import { resolveResidentAnimationFrames } from '../../engine/animation/residentAnimationFrames';
import { applyMatchingAnimationLayers } from '../../engine/renderer/appearanceAnimation';
import type { ResidentAnimationState } from '../../engine/animation/playback';
import { appearancePreviewCache, appearancePreviewSpriteKey } from './appearancePreviewCache';
import { palette, radii } from '../../ui/theme';

const DIRECTIONS: readonly { readonly direction: AnimationDirection; readonly label: string }[] = [
  { direction: 'south', label: 'Front' },
  { direction: 'east', label: 'Right side' },
  { direction: 'north', label: 'Rear' },
  { direction: 'west', label: 'Left side' },
];
const STATES: readonly ResidentAnimationState[] = ['idle', 'walk'];
const PIXEL_SAMPLING = { filter: FilterMode.Nearest };
const PREVIEW_ANCHOR = { x: 80, y: 146 };
const PREVIEW_SCALE = 4;

interface PreviewSpriteProps {
  readonly providerId: string;
  readonly layer: CharacterLayer;
  readonly body: AssetDefinition;
}

function PreviewSprite({ providerId, layer, body }: PreviewSpriteProps) {
  const definition = layer.definition;
  const cacheKey = `${providerId}:${definition.texturePath}`;
  const estimatedDecodedBytes = definition.dimensions.width * definition.dimensions.height * 4;
  const withinDecodeLimit = estimatedDecodedBytes <= MAX_TEXTURE_DECODED_RGBA_BYTES;
  const cachedImage = withinDecodeLimit ? appearancePreviewCache.get(cacheKey) : undefined;
  const source = definition && withinDecodeLimit && !cachedImage
    ? textureSourceFor(providerId, definition.id) ?? null
    : null;
  const loadedImage = useImage(source);
  const image: SkImage | undefined = cachedImage ?? loadedImage ?? undefined;

  useEffect(() => {
    if (!cachedImage && loadedImage && withinDecodeLimit) appearancePreviewCache.set(cacheKey, loadedImage);
  }, [cacheKey, cachedImage, loadedImage, withinDecodeLimit]);

  if (!image || !withinDecodeLimit) return null;

  const placement = layer.layer === 'body'
    ? placeAsset(definition, PREVIEW_ANCHOR, PREVIEW_SCALE)
    : placeCharacterLayer(body, definition, PREVIEW_ANCHOR, PREVIEW_SCALE);
  const frame = placement.source ?? assetFrame(definition);

  return (
    <Atlas
      image={image}
      sprites={[Skia.XYWHRect(frame.x, frame.y, frame.width, frame.height)]}
      transforms={[Skia.RSXform(PREVIEW_SCALE, 0, placement.x, placement.y)]}
      sampling={PIXEL_SAMPLING}
    />
  );
}

export interface CharacterPreviewProps {
  readonly appearance: Appearance;
  readonly manifest: AssetManifest;
  readonly reduceMotion?: boolean;
  readonly paused?: boolean;
}

function animationFor(
  manifest: AssetManifest,
  state: ResidentAnimationState,
  direction: AnimationDirection,
) {
  return manifest.animations?.find((animation) => animation.id === `animation.${state}.${direction}`);
}

export function CharacterPreview({ appearance, manifest, reduceMotion = false, paused = false }: CharacterPreviewProps) {
  const [direction, setDirection] = useState<AnimationDirection>('south');
  const [state, setState] = useState<ResidentAnimationState>('idle');
  const [elapsedMs, setElapsedMs] = useState(0);
  const resolution = useMemo(() => resolveAppearance(appearance, manifest), [appearance, manifest]);
  const assetsById = useMemo(() => new Map(manifest.assets.map((asset) => [asset.id, asset])), [manifest.assets]);
  const supportedDirections = useMemo(() => DIRECTIONS.filter(({ direction: candidate }) =>
    STATES.every((candidateState) => {
      const animation = animationFor(manifest, candidateState, candidate);
      return animation !== undefined && animation.frames.length > 0;
    })), [manifest]);
  const activeAnimation = animationFor(manifest, state, direction);
  const frameDuration = activeAnimation && Number.isFinite(activeAnimation.duration) && activeAnimation.duration > 0
    ? activeAnimation.duration
    : state === 'idle' ? 700 : 120;

  useEffect(() => {
    if (!supportedDirections.some(({ direction: candidate }) => candidate === direction)) {
      setDirection(supportedDirections[0]?.direction ?? 'south');
    }
  }, [direction, supportedDirections]);

  useEffect(() => {
    setElapsedMs(0);
  }, [activeAnimation, direction, reduceMotion, state]);

  useEffect(() => {
    if (reduceMotion || paused || !activeAnimation) return undefined;
    const timer = setInterval(() => setElapsedMs((elapsed) => elapsed + frameDuration), frameDuration);
    return () => clearInterval(timer);
  }, [activeAnimation, frameDuration, paused, reduceMotion]);

  const animation = useMemo(() => resolveResidentAnimationFrames(
    manifest.animations ?? [],
    state,
    direction,
    reduceMotion ? 0 : elapsedMs,
    (assetId) => assetsById.get(assetId),
  ), [assetsById, direction, elapsedMs, manifest.animations, reduceMotion, state]);
  const layers = useMemo(
    () => applyMatchingAnimationLayers(resolution.layers, animation),
    [animation, resolution.layers],
  );
  const body = resolution.layers.find((layer) => layer.layer === 'body')?.definition;
  const canChoosePose = supportedDirections.length > 0;

  return (
    <View
      accessibilityLabel={`Character preview, ${DIRECTIONS.find((option) => option.direction === direction)?.label ?? 'front'} direction, ${state}`}
      style={styles.card}
    >
      <Text accessibilityRole="header" style={styles.title}>Character preview</Text>
      <View style={styles.stage}>
        {body ? (
          <Canvas style={styles.canvas}>
            {layers.map((layer) => (
              <PreviewSprite
                key={appearancePreviewSpriteKey(manifest.pack.id, layer.layer, layer.definition.texturePath)}
                providerId={manifest.pack.id}
                layer={layer}
                body={body}
              />
            ))}
          </Canvas>
        ) : (
          <Text style={styles.emptyText}>No character preview is available in this pack.</Text>
        )}
      </View>
      {canChoosePose ? (
        <>
          <View style={styles.controls} accessibilityLabel="Preview direction">
            {DIRECTIONS.filter(({ direction: candidate }) =>
              supportedDirections.some((option) => option.direction === candidate)).map(({ direction: candidate, label }) => (
              <Pressable
                key={candidate}
                accessibilityRole="button"
                accessibilityLabel={`Preview direction: ${label}`}
                accessibilityState={{ selected: direction === candidate }}
                onPress={() => setDirection(candidate)}
                style={[styles.control, direction === candidate && styles.controlSelected]}
              >
                <Text style={[styles.controlText, direction === candidate && styles.controlTextSelected]}>{label}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.controls} accessibilityLabel="Preview animation">
            {STATES.map((candidate) => (
              <Pressable
                key={candidate}
                accessibilityRole="button"
                accessibilityLabel={`Preview ${candidate} animation`}
                accessibilityState={{ selected: state === candidate }}
                onPress={() => setState(candidate)}
                style={[styles.control, styles.stateControl, state === candidate && styles.controlSelected]}
              >
                <Text style={[styles.controlText, state === candidate && styles.controlTextSelected]}>{candidate}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
      {reduceMotion ? <Text style={styles.motionNote}>Motion preview paused</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 8, padding: 10, borderWidth: 1, borderColor: palette.borderStrong, borderRadius: radii.card, backgroundColor: palette.surfaceInteractiveDeep },
  title: { color: palette.mintSoft, fontSize: 12, fontWeight: '800' },
  stage: { minHeight: 152, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: radii.control, backgroundColor: palette.surface },
  canvas: { width: 160, height: 152 },
  emptyText: { color: '#A9B6B2', fontSize: 12 },
  controls: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 6 },
  control: { minWidth: 62, minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 6, borderWidth: 1, borderColor: palette.borderInteractive, borderRadius: radii.control, backgroundColor: palette.surfaceRaised },
  stateControl: { minWidth: 78 },
  controlSelected: { borderColor: palette.selected, backgroundColor: palette.selectedSurfaceStrong },
  controlText: { color: palette.textSecondary, fontSize: 10, fontWeight: '700' },
  controlTextSelected: { color: palette.accentText },
  motionNote: { color: '#A9B6B2', fontSize: 10, textAlign: 'center' },
});
