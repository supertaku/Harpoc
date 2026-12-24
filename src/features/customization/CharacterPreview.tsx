import { useCallback, useEffect, useMemo, useState } from 'react';
import { Group, Image, FilterMode, useImage, type SkImage } from '@shopify/react-native-skia';
import { Canvas } from '../../ui/Canvas';
import {PixelRatio, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Appearance } from '../../contracts/appearance';
import type { AnimationDirection, AssetDefinition, AssetManifest } from '../../assets/types';
import { resolveAppearance } from '../../assets/customization/resolveAppearance';
import { assetFrame, placeAsset, placeCharacterLayer, type CharacterLayer } from '../../assets/rendering/placement';
import { characterTextureFor } from '../../assets/characterTextures';
import { MAX_TEXTURE_DECODED_RGBA_BYTES } from '../../assets/validation/manifest';
import { resolveResidentAnimationFrames } from '../../engine/animation/residentAnimationFrames';
import { applyMatchingAnimationLayers } from '../../engine/renderer/appearanceAnimation';
import type { ResidentAnimationState } from '../../engine/animation/playback';
import { appearancePreviewCache, appearancePreviewSpriteKey } from './appearancePreviewCache';
import { palette } from '../../ui/theme';
import { TownIcon } from '../../ui/TownIcon';

const DIRECTIONS: readonly { readonly direction: AnimationDirection; readonly label: string }[] = [
  { direction: 'south', label: 'Front' },
  { direction: 'east', label: 'Right' },
  { direction: 'north', label: 'Back' },
  { direction: 'west', label: 'Left' },
];
const STATES: readonly ResidentAnimationState[] = ['idle', 'walk'];
const PIXEL_SAMPLING = { filter: FilterMode.Nearest };

// Retain one decoded image per visible layer while the scrolling thumbnail
// cache turns over. Never draw a half-loaded outfit, even after a shuffle.
type Sheet = { path: string; image: SkImage; resolution: number };
function SheetLoader({ providerId, layer, onReady }: {
  providerId: string;
  layer: CharacterLayer;
  onReady: (slot: string, sheet: Sheet) => void;
}) {
  const { texturePath } = layer.definition;
  const texture = characterTextureFor(providerId, layer.definition);
  const key = `${providerId}:${texturePath}:${texture.resolution}`;
  const withinLimit = texture.width * texture.height * 4 <= MAX_TEXTURE_DECODED_RGBA_BYTES;
  const [cached] = useState(() => withinLimit ? appearancePreviewCache.get(key) : undefined);
  const loaded = useImage(withinLimit && !cached ? texture.source ?? null : null);
  const image = cached ?? loaded;
  useEffect(() => {
    if (!image) return;
    if (!cached) appearancePreviewCache.set(key, image);
    onReady(layer.layer, { path: texturePath, image, resolution: texture.resolution });
  }, [cached, image, key, layer.layer, onReady, texturePath, texture.resolution]);
  return null;
}

function PreviewSprite({ layer, body, anchor, scale, image, resolution }: {
  scale: number;
  anchor: { x: number; y: number };
  image: SkImage;
  resolution: number;
  layer: CharacterLayer;
  body: AssetDefinition;
}) {
  const definition = layer.definition;
  const placement = layer.layer === 'body'
    ? placeAsset(definition, anchor, scale)
    : placeCharacterLayer(body, definition, anchor, scale);
  const frame = placement.source ?? assetFrame(definition);

  // Clip exactly one logical frame. The generated atlas carries its own
  // high-resolution edge detail, so nearest sampling keeps it crisp.
  const x=PixelRatio.roundToNearestPixel(placement.x),y=PixelRatio.roundToNearestPixel(placement.y);
  return (
    <Group clip={{x,y,width:frame.width*scale,height:frame.height*scale}}>
      <Image image={image} x={x-frame.x*scale} y={y-frame.y*scale}
        width={image.width()*scale/resolution} height={image.height()*scale/resolution}
        fit="fill" sampling={PIXEL_SAMPLING}/>
    </Group>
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
  const [sheets, setSheets] = useState<Record<string, Sheet>>({});
  const onReady = useCallback((slot: string, sheet: Sheet) => {
    setSheets(current => ({ ...current, [slot]: sheet }));
  }, []);
  const ready = layers.every(({ layer, definition }) => sheets[layer]?.path === definition.texturePath);
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const anchor = { x: Math.round(stage.width / 2), y: Math.round(stage.height * 0.89) };
  const frame = body && assetFrame(body);
  const density=PixelRatio.get();
  const scale = frame ? Math.max(1, Math.floor(density*Math.min(
    (stage.width - 8) / frame.width, anchor.y / frame.height, 14,
  )))/density : 1;
  function rotate(step: number) {
    const index = supportedDirections.findIndex((d) => d.direction === direction);
    setDirection(supportedDirections[(index + step + supportedDirections.length) % supportedDirections.length]!.direction);
  }

  return (
    <View
      accessibilityLabel={`Character preview, ${DIRECTIONS.find((option) => option.direction === direction)?.label ?? 'front'} direction, ${state}`}
      style={styles.card}
    >
      <View style={styles.stage} onLayout={({ nativeEvent: { layout } }) =>
        setStage({ width: layout.width, height: layout.height })}>
        <View style={styles.plinth}><View style={styles.shadow} /></View>
        {layers.map(layer => (
          <SheetLoader key={appearancePreviewSpriteKey(manifest.pack.id, layer.layer, layer.definition.texturePath)}
            providerId={manifest.pack.id} layer={layer} onReady={onReady} />
        ))}
        {body ? ready && (
          <Canvas style={StyleSheet.absoluteFill}>
            {layers.map((layer) => (
              <PreviewSprite
                key={appearancePreviewSpriteKey(manifest.pack.id, layer.layer, layer.definition.texturePath)}
                image={sheets[layer.layer]!.image}
                resolution={sheets[layer.layer]!.resolution}
                layer={layer}
                body={body}
                anchor={anchor}
                scale={scale}
              />
            ))}
          </Canvas>
        ) : (
          <Text style={styles.emptyText}>No character preview is available in this pack.</Text>
        )}
      </View>
      {supportedDirections.length > 0 && (
        <View style={styles.controls}>
          <Pressable accessibilityRole="button" accessibilityLabel="Turn left" onPress={() => rotate(-1)} style={styles.turn}>
            <TownIcon name="previous" size={20} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={state === 'idle' ? 'Preview walking' : 'Preview standing'}
            disabled={reduceMotion} accessibilityState={{ disabled: reduceMotion, selected: state === 'walk' }}
            style={[styles.pose, state === 'walk' && styles.walking]}
            onPress={() => setState(state === 'idle' ? 'walk' : 'idle')}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.poseText}>{reduceMotion ? 'Still' : state === 'idle' ? 'Walk' : 'Stand'}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Turn right" onPress={() => rotate(1)} style={styles.turn}>
            <TownIcon name="next" size={20} />
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, alignItems: 'center', paddingBottom: 12 },
  stage: { flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center' },
  plinth: { position: 'absolute', bottom: '4%', width: '92%', maxWidth: 246, height: '14%', borderRadius: 1000,
    borderBottomWidth: 6, borderColor: '#92B995', backgroundColor: '#F4F5D6', alignItems: 'center', justifyContent: 'center' },
  shadow: { width: '55%', height: '46%', backgroundColor: '#D1DCB6', borderRadius: 1000 },
  emptyText: { color: palette.canvas, fontSize: 12 },
  controls: { flexDirection: 'row', alignItems: 'center', maxWidth: 190, backgroundColor: '#FCFAE9', borderRadius: 28 },
  turn: { width: 48, height: 48, justifyContent: 'center', alignItems: 'center' },
  pose: { flex: 1, height: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 22 },
  walking: { backgroundColor: palette.accentText },
  poseText: { color: palette.canvas, fontFamily: 'Round', fontSize: 15 },
});
