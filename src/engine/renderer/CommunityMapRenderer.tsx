import { townOverview } from './townOverview';
import { walkableTileCenter } from '../interaction/residentInteraction';
import { gestureFrame, residentGesture } from './residentGestures';
import { passagePose, passageDuration } from '../simulation/doorway';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Atlas,
  Canvas,
  Circle,
  Oval,
  FilterMode,
  FontStyle,
  Group,
  ImageShader,
  Image,
  Paint,
  Rect,
  RoundedRect,
  Skia,
  Text,
  Vertices,
  useImage,
  type SkImage,
} from '@shopify/react-native-skia';
import type {
  AnimationDefinition,
  AssetDefinition,
  AssetRectangle,
} from '../../assets/types';
import type { AppearanceResolution } from '../../assets/customization/resolveAppearance';
import { resolveAppearance } from '../../assets/customization/resolveAppearance';
import { AssetRegistry } from '../../assets/registry';
import { textureSourceFor } from '../../assets/textureSources';
import { TextureCache, MAX_TEXTURE_CACHE_BYTES } from '../../assets/textureCache';
import { MAX_TEXTURE_DECODED_RGBA_BYTES } from '../../assets/validation/manifest';
import {
  assetFrame,
  orderCharacterLayers,
  placeAsset,
  placeCharacterLayer,
  type CharacterLayer,
} from '../../assets/rendering/placement';
import type { CameraState, CameraViewport, TileTransform, WorldMap, WorldTileLayer } from '../../contracts/world-map';
import type { ResidentRenderData } from '../../contracts/resident-rendering';
import type { Direction, ResidentId, Vector2 } from '../../contracts/world';
import { screenToWorld } from '../camera/geometry';
import { useDerivedValue, runOnJS, useAnimatedReaction, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { createCommunityResidentSimulation } from '../simulation/communityResidents';
import { MAX_SIMULATION_DELTA_MS, relocateResident, simulateResidents } from '../simulation/simulateResidents';
import { summonResidentToPlaza } from '../simulation/summonPosition';
import type { ResidentSimulationState, SimulatedResident } from '../simulation/types';
import { palette } from '../../ui/theme';
import {
  areResidentAnimationSheetsLoaded,
  createAnimationTextureSheetCatalog,
  resolveResidentAnimationFrames,
  type AnimationTextureSheet,
} from '../animation/residentAnimationFrames';
import type { ResidentAnimationState } from '../animation/playback';
import {
  ENVIRONMENT_ANIMATION_OBJECT_CLASS,
  ENVIRONMENT_ANIMATIONS,
  environmentRectangleIntersectsViewport,
  environmentAnimationFrameIndex,
  shouldRunEnvironmentAnimation,
  type EnvironmentAnimationDefinition,
} from '../animation/environmentAnimations';
import {
  createSceneDrawPlan,
  groupTransformedTileSprites,
  tileTextureCorners,
  type DepthDrawCommand,
  type RenderBounds,
  type TransformedTileSprite,
} from './drawPlan';
import { residentDecorationLayout } from './residentDecorationLayout';
import { applyMatchingAnimationLayers } from './appearanceAnimation';
import {
  resolveActiveTextureImage,
  retainActiveTextureImages,
  setActiveTextureImage,
} from './activeTextureImages';
import {
  addMapTextureAliases,
  createMapTextureCatalog,
  type MapTextureSheet,
} from './mapTextureCatalog';

export type AssetPackId = 'placeholder' | 'alternate' | 'limezu';

const textureCache = new TextureCache<SkImage>(
  256,
  MAX_TEXTURE_CACHE_BYTES,
  (image) => image.width() * image.height() * 4,
);
const PIXEL_SAMPLING = { filter: FilterMode.Nearest };
const RESIDENT_RENDER_INTERVAL_MS = 1000 / 30;
const ASSET_IDS = {
  grass: 'terrain.grass.default',
  path: 'terrain.path.stone',
  house: 'building.house.small',
  tree: 'prop.tree.oak',
  bench: 'prop.bench.wood',
  body: 'character.body.standard',
  hair: 'character.hair.short',
  top: 'character.top.casual',
  pants: 'character.pants.jeans',
  shoes: 'character.footwear.sneakers',
} as const;

interface Texture {
  readonly definition: AssetDefinition | undefined;
  readonly image: SkImage | null;
}

interface TileSprite {
  readonly source: AssetRectangle;
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

interface ResidentAnimationSnapshot extends ResidentPositionUpdate {
  readonly gesture: ReturnType<typeof residentGesture>;
  readonly passage?: ReturnType<typeof passagePose>;
  readonly direction: Direction;
  readonly animationState: ResidentAnimationState;
  readonly elapsedMs: number;
}

interface ResidentAnimationRenderContext {
  readonly packId: AssetPackId;
  readonly definitions: readonly AnimationDefinition[];
  readonly registry: AssetRegistry;
  readonly baseSheetImages: ReadonlyMap<string, SkImage>;
  readonly sheetImages: ReadonlyMap<string, SkImage>;
}

interface ResidentAppearanceTextureSheet {
  readonly cacheKey: string;
  readonly packId: AssetPackId;
  readonly representativeAssetId: string;
  readonly definition: AssetDefinition;
}

function useAssetTexture(registry: AssetRegistry, packId: AssetPackId, requestedId: string): Texture {
  const definition = registry.resolve(requestedId).definition;
  const assetId = definition?.id ?? requestedId;
  const cacheKey = `${packId}:${definition?.texturePath ?? assetId}`;
  const estimatedDecodedBytes = definition
    ? definition.dimensions.width * definition.dimensions.height * 4
    : Number.POSITIVE_INFINITY;
  const withinDecodeLimit = estimatedDecodedBytes <= MAX_TEXTURE_DECODED_RGBA_BYTES;
  const cachedImage = withinDecodeLimit ? textureCache.get(cacheKey) : undefined;
  const source = withinDecodeLimit && !cachedImage ? textureSourceFor(packId, assetId) ?? null : null;
  const loadedImage = useImage(source);

  useEffect(() => {
    if (!cachedImage && loadedImage) textureCache.set(cacheKey, loadedImage);
  }, [cacheKey, cachedImage, loadedImage]);

  return useMemo(
    () => ({ definition, image: withinDecodeLimit ? cachedImage ?? loadedImage : null }),
    [definition, withinDecodeLimit, cachedImage, loadedImage],
  );
}

interface AnimatedEnvironmentSpriteProps {
  readonly animation: EnvironmentAnimationDefinition;
  readonly rectangle: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly registry: AssetRegistry;
  readonly packId: AssetPackId;
  readonly camera: SharedValue<CameraState>;
  readonly viewport: CameraViewport;
  readonly active: boolean;
  readonly reduceMotion: boolean;
}

const AnimatedEnvironmentSprite = memo(function AnimatedEnvironmentSprite({
  animation,
  rectangle,
  registry,
  packId,
  camera,
  viewport,
  active,
  reduceMotion,
}: AnimatedEnvironmentSpriteProps) {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [onScreen, setOnScreen] = useState(false);
  const texture = useAssetTexture(registry, packId, animation.assetId);
  const exactTextureLoaded = texture.definition?.id === animation.assetId && texture.image !== null;
  const shouldRun = exactTextureLoaded && shouldRunEnvironmentAnimation(active, onScreen, reduceMotion);

  useAnimatedReaction(
    () => environmentRectangleIntersectsViewport(camera.value, viewport, rectangle),
    (visible, previous) => {
      if (visible !== previous) runOnJS(setOnScreen)(visible);
    },
    [camera, rectangle, viewport.height, viewport.width],
  );

  useEffect(() => {
    if (!shouldRun || animation.frames.length <= 1 || animation.frameDurationMs <= 0) return undefined;
    const timer = setInterval(() => setElapsedMs((elapsed) => elapsed + animation.frameDurationMs), animation.frameDurationMs);
    return () => clearInterval(timer);
  }, [animation.frameDurationMs, animation.frames.length, shouldRun]);

  if (!exactTextureLoaded || !texture.image) return null;
  const frameIndex = environmentAnimationFrameIndex(
    elapsedMs + rectangle.x * 13,
    animation.frameDurationMs,
    animation.frames.length,
    reduceMotion,
  );
  const frame = animation.frames[frameIndex];
  if (!frame) return null;

  return (
    <Atlas
      image={texture.image}
      sprites={[Skia.XYWHRect(frame.x, frame.y, frame.width, frame.height)]}
      transforms={[Skia.RSXform(1, 0, rectangle.x, rectangle.y)]}
      sampling={PIXEL_SAMPLING}
    />
  );
});

interface AnimationTextureSheetLoaderProps {
  readonly sheet: AnimationTextureSheet;
  readonly onLoaded: (cacheKey: string, image: SkImage) => void;
}

/** One image hook per unique pack-relative animation sheet, not per frame ID. */
const AnimationTextureSheetLoader = memo(function AnimationTextureSheetLoader({ sheet, onLoaded }: AnimationTextureSheetLoaderProps) {
  const cachedImage = textureCache.get(sheet.cacheKey);
  const estimatedDecodedBytes = sheet.definition.dimensions.width * sheet.definition.dimensions.height * 4;
  const source = estimatedDecodedBytes <= MAX_TEXTURE_DECODED_RGBA_BYTES && !cachedImage
    ? textureSourceFor(sheet.packId, sheet.representativeAssetId) ?? null
    : null;
  const loadedImage = useImage(source);

  useEffect(() => {
    const image = cachedImage ?? loadedImage;
    if (!image) return;
    if (!cachedImage) textureCache.set(sheet.cacheKey, image);
    onLoaded(sheet.cacheKey, image);
  }, [cachedImage, loadedImage, onLoaded, sheet.cacheKey]);

  return null;
});

interface MapTextureSheetLoaderProps {
  readonly sheet: MapTextureSheet;
  readonly activeImage: SkImage | undefined;
  readonly onLoaded: (cacheKey: string, image: SkImage) => void;
}

/** Load one unique map-referenced texture path and keep its active image in the parent. */
const MapTextureSheetLoader = memo(function MapTextureSheetLoader({ sheet, activeImage, onLoaded }: MapTextureSheetLoaderProps) {
  const cachedImage = activeImage ?? textureCache.get(sheet.cacheKey);
  const estimatedDecodedBytes = sheet.definition.dimensions.width * sheet.definition.dimensions.height * 4;
  const source = estimatedDecodedBytes <= MAX_TEXTURE_DECODED_RGBA_BYTES && !cachedImage
    ? sheet.source
    : null;
  const loadedImage = useImage(source);
  const notifiedImage = useRef<SkImage | null>(null);

  useEffect(() => {
    const image = cachedImage ?? loadedImage;
    if (!image) return;
    if (notifiedImage.current === image) return;
    notifiedImage.current = image;
    onLoaded(sheet.cacheKey, image);
  }, [activeImage, cachedImage, loadedImage, onLoaded, sheet.cacheKey]);

  return null;
});

interface ResidentAppearanceTextureLoaderProps {
  readonly sheet: ResidentAppearanceTextureSheet;
  readonly activeImage: SkImage | undefined;
  readonly onLoaded: (cacheKey: string, image: SkImage) => void;
}

/** Load one selected appearance texture per unique pack-relative path. */
const ResidentAppearanceTextureLoader = memo(function ResidentAppearanceTextureLoader({ sheet, activeImage, onLoaded }: ResidentAppearanceTextureLoaderProps) {
  const cachedImage = activeImage ?? textureCache.get(sheet.cacheKey);
  const estimatedDecodedBytes = sheet.definition.dimensions.width * sheet.definition.dimensions.height * 4;
  const source = estimatedDecodedBytes <= MAX_TEXTURE_DECODED_RGBA_BYTES && !cachedImage
    ? textureSourceFor(sheet.packId, sheet.representativeAssetId) ?? null
    : null;
  const loadedImage = useImage(source);
  const notifiedImage = useRef<SkImage | null>(null);

  useEffect(() => {
    const image = cachedImage ?? loadedImage;
    if (!image) return;
    if (notifiedImage.current === image) return;
    notifiedImage.current = image;
    onLoaded(sheet.cacheKey, image);
  }, [activeImage, cachedImage, loadedImage, onLoaded, sheet.cacheKey]);

  return null;
});

function makeSprite(
  image: SkImage | null,
  source: AssetRectangle,
  x: number,
  y: number,
  scale: number,
  key: string,
) {
  if (!image) return null;
  return (
    <Atlas
      key={key}
      image={image}
      sprites={[Skia.XYWHRect(source.x, source.y, source.width, source.height)]}
      transforms={[Skia.RSXform(scale, 0, x, y)]}
      sampling={PIXEL_SAMPLING}
    />
  );
}

function makeSpriteAtSize(
  image: SkImage | null,
  definition: AssetDefinition | undefined,
  x: number,
  y: number,
  width: number,
  height: number,
  key: string,
  tileTransform?: TileTransform,
) {
  if (!image || !definition) return null;
  const source = assetFrame(definition);
  const sprite = makeSprite(image, source, x, y, 1, key);
  if (!sprite) return null;
  const resized = (
    <Group key={key} origin={{ x, y }} transform={[{ scaleX: width / source.width }, { scaleY: height / source.height }]}>
      {sprite}
    </Group>
  );
  const parts = tileTransform ? tileTransformParts(tileTransform) : null;
  if (!parts) return resized;
  return (
    <Group
      key={`${key}-transform`}
      origin={{ x: x + width / 2, y: y + height / 2 }}
      transform={[{ rotate: parts.rotation }, { scaleX: parts.scaleX }, { scaleY: parts.scaleY }]}
    >
      {resized}
    </Group>
  );
}

function tileTransformParts(transform: TileTransform): { rotation: number; scaleX: number; scaleY: number } | null {
  const { flipHorizontal: h, flipVertical: v, flipDiagonal: d } = transform;
  if (!h && !v && !d) return null;
  if (!d) return { rotation: 0, scaleX: h ? -1 : 1, scaleY: v ? -1 : 1 };
  if (!h && !v) return { rotation: Math.PI / 2, scaleX: 1, scaleY: -1 };
  if (h && !v) return { rotation: Math.PI / 2, scaleX: 1, scaleY: 1 };
  if (!h && v) return { rotation: -Math.PI / 2, scaleX: 1, scaleY: 1 };
  return { rotation: Math.PI / 2, scaleX: -1, scaleY: 1 };
}

function useTextures(registry: AssetRegistry, packId: AssetPackId): ReadonlyMap<string, Texture> {
  const grass = useAssetTexture(registry, packId, ASSET_IDS.grass);
  const path = useAssetTexture(registry, packId, ASSET_IDS.path);
  const house = useAssetTexture(registry, packId, ASSET_IDS.house);
  const tree = useAssetTexture(registry, packId, ASSET_IDS.tree);
  const bench = useAssetTexture(registry, packId, ASSET_IDS.bench);
  const body = useAssetTexture(registry, packId, ASSET_IDS.body);
  const hair = useAssetTexture(registry, packId, ASSET_IDS.hair);
  const top = useAssetTexture(registry, packId, ASSET_IDS.top);
  const pants = useAssetTexture(registry, packId, ASSET_IDS.pants);
  const shoes = useAssetTexture(registry, packId, ASSET_IDS.shoes);

  return useMemo(() => new Map([
    [grass.definition?.id ?? ASSET_IDS.grass, grass],
    [path.definition?.id ?? ASSET_IDS.path, path],
    [house.definition?.id ?? ASSET_IDS.house, house],
    [tree.definition?.id ?? ASSET_IDS.tree, tree],
    [bench.definition?.id ?? ASSET_IDS.bench, bench],
    [body.definition?.id ?? ASSET_IDS.body, body],
    [hair.definition?.id ?? ASSET_IDS.hair, hair],
    [top.definition?.id ?? ASSET_IDS.top, top],
    [pants.definition?.id ?? ASSET_IDS.pants, pants],
    [shoes.definition?.id ?? ASSET_IDS.shoes, shoes],
  ]), [grass, path, house, tree, bench, body, hair, top, pants, shoes]);
}

function createResidentAppearanceTextureCatalog(
  packId: AssetPackId,
  appearances: ReadonlyMap<ResidentId, AppearanceResolution>,
  baseTextures: ReadonlyMap<string, Texture>,
): readonly ResidentAppearanceTextureSheet[] {
  const loadedTexturePaths = new Set(
    [...baseTextures.values()].flatMap(({ definition }) => definition ? [definition.texturePath] : []),
  );
  const sheets = new Map<string, ResidentAppearanceTextureSheet>();

  for (const appearance of appearances.values()) {
    for (const { definition } of appearance.layers) {
      if (baseTextures.has(definition.id) || loadedTexturePaths.has(definition.texturePath)) continue;
      if (textureSourceFor(packId, definition.id) === undefined) continue;

      const cacheKey = `${packId}:${definition.texturePath}`;
      if (sheets.has(cacheKey)) continue;
      sheets.set(cacheKey, {
        cacheKey,
        packId,
        representativeAssetId: definition.id,
        definition,
      });
    }
  }

  return [...sheets.values()];
}

function addResolvedAppearanceTextures(
  baseTextures: ReadonlyMap<string, Texture>,
  appearances: ReadonlyMap<ResidentId, AppearanceResolution>,
  packId: AssetPackId,
  activeAppearanceImages: ReadonlyMap<string, SkImage>,
): ReadonlyMap<string, Texture> {
  const textures = new Map(baseTextures);

  for (const appearance of appearances.values()) {
    for (const { definition } of appearance.layers) {
      if (textures.has(definition.id)) continue;
      const cacheKey = `${packId}:${definition.texturePath}`;
      const baseTexture = [...baseTextures.values()].find(
        (texture) => texture.definition?.texturePath === definition.texturePath,
      );
      const withinDecodeLimit = definition.dimensions.width * definition.dimensions.height * 4
        <= MAX_TEXTURE_DECODED_RGBA_BYTES;
      const image = withinDecodeLimit
    ? baseTexture?.image ?? resolveActiveTextureImage(cacheKey, activeAppearanceImages, (key) => textureCache.get(key)) ?? null
        : null;
      textures.set(definition.id, { definition, image });
    }
  }

  return textures;
}

function visibleBounds(camera: CameraState, viewport: CameraViewport, map: WorldMap): RenderBounds {
  const topLeft = screenToWorld({ x: 0, y: 0 }, camera);
  const bottomRight = screenToWorld({ x: viewport.width, y: viewport.height }, camera);
  // A small prefetch margin keeps edges populated between culling refreshes.
  const marginX = 76 / camera.zoom + 20;
  const marginY = 76 / camera.zoom + 40;
  return {
    left: Math.max(map.bounds.x, Math.min(topLeft.x, bottomRight.x) - marginX),
    top: Math.max(map.bounds.y, Math.min(topLeft.y, bottomRight.y) - marginY),
    right: Math.min(map.bounds.x + map.bounds.width, Math.max(topLeft.x, bottomRight.x) + marginX),
    bottom: Math.min(map.bounds.y + map.bounds.height, Math.max(topLeft.y, bottomRight.y) + marginY),
  };
}

function tileAtlases(
  layer: WorldTileLayer,
  map: WorldMap,
  bounds: ReturnType<typeof visibleBounds>,
  textures: ReadonlyMap<string, Texture>,
): ReactNode[] {
  const startColumn = Math.max(0, Math.floor((bounds.left - map.bounds.x) / map.tileSize.x));
  const endColumn = Math.min(layer.columns, Math.ceil((bounds.right - map.bounds.x) / map.tileSize.x));
  const startRow = Math.max(0, Math.floor((bounds.top - map.bounds.y) / map.tileSize.y));
  const endRow = Math.min(layer.rows, Math.ceil((bounds.bottom - map.bounds.y) / map.tileSize.y));
  const spritesByAsset = new Map<string, { image: SkImage | null; sprites: TileSprite[] }>();
  const transformedSprites: TransformedTileSprite[] = [];

  for (let row = startRow; row < endRow; row += 1) {
    for (let column = startColumn; column < endColumn; column += 1) {
      const cell = layer.cells[row * layer.columns + column];
      if (!cell) continue;
      const texture = textures.get(cell.assetId);
      if (!texture?.definition) continue;
      const bucket = spritesByAsset.get(cell.assetId) ?? { image: texture.image, sprites: [] };
      const frame = assetFrame(texture.definition);
      const x = map.bounds.x + column * map.tileSize.x;
      const y = map.bounds.y + row * map.tileSize.y;
      const scale = Math.min(map.tileSize.x / frame.width, map.tileSize.y / frame.height);
      if (cell.flipHorizontal || cell.flipVertical || cell.flipDiagonal) {
        transformedSprites.push({ assetId: cell.assetId, source: frame, x, y, scale, transform: cell });
      } else {
        bucket.sprites.push({ source: frame, x, y, scale });
      }
      spritesByAsset.set(cell.assetId, bucket);
    }
  }

  const nodes: ReactNode[] = [];
  for (const [assetId, bucket] of spritesByAsset) {
    if (bucket.image && bucket.sprites.length > 0) {
      nodes.push(
        <Atlas
          key={`layer-${layer.id}-${assetId}`}
          image={bucket.image}
          sprites={bucket.sprites.map(({ source }) => Skia.XYWHRect(source.x, source.y, source.width, source.height))}
          transforms={bucket.sprites.map(({ x, y, scale }) => Skia.RSXform(scale, 0, x, y))}
          sampling={PIXEL_SAMPLING}
        />,
      );
    }
  }

  groupTransformedTileSprites(transformedSprites).forEach((batch, batchIndex) => {
    const image = textures.get(batch.assetId)?.image;
    if (!image) return;

    const vertices: { x: number; y: number }[] = [];
    const textureCoordinates: { x: number; y: number }[] = [];
    const indices: number[] = [];
    batch.sprites.forEach((tile) => {
      const { source, x, y, scale } = tile;
      const sourceWidth = source.width * scale;
      const sourceHeight = source.height * scale;
      const width = tile.transform.flipDiagonal ? sourceHeight : sourceWidth;
      const height = tile.transform.flipDiagonal ? sourceWidth : sourceHeight;
      const centerX = x + sourceWidth / 2;
      const centerY = y + sourceHeight / 2;
      const destinationX = centerX - width / 2;
      const destinationY = centerY - height / 2;
      const destination = [
        { x: destinationX, y: destinationY },
        { x: destinationX + width, y: destinationY },
        { x: destinationX + width, y: destinationY + height },
        { x: destinationX, y: destinationY + height },
      ];
      const halfPixel = 0.5;
      const sourceCorners = [
        { x: source.x + halfPixel, y: source.y + halfPixel },
        { x: source.x + source.width - halfPixel, y: source.y + halfPixel },
        { x: source.x + source.width - halfPixel, y: source.y + source.height - halfPixel },
        { x: source.x + halfPixel, y: source.y + source.height - halfPixel },
      ];
      const cornerOrder = tileTextureCorners(tile.transform);
      const vertexOffset = vertices.length;
      vertices.push(...destination);
      textureCoordinates.push(...cornerOrder.map(([u, v]) => sourceCorners[v === 0 ? (u === 0 ? 0 : 1) : (u === 0 ? 3 : 2)]));
      indices.push(vertexOffset, vertexOffset + 1, vertexOffset + 2, vertexOffset, vertexOffset + 2, vertexOffset + 3);
    });

    nodes.push(
      <Vertices
        key={`layer-${layer.id}-${batch.assetId}-transformed-${batchIndex}`}
        mode="triangles"
        vertices={vertices}
        textures={textureCoordinates}
        indices={indices}
      >
        <Paint>
          <ImageShader image={image} sampling={PIXEL_SAMPLING} />
        </Paint>
      </Vertices>,
    );
  });
  return nodes;
}

function characterLayers(appearance: AppearanceResolution): { body: AssetDefinition | undefined; layers: CharacterLayer[] } {
  const body = appearance.layers.find(({ layer }) => layer === 'body')?.definition;
  if (!body) return { body: undefined, layers: [] };

  const layers = appearance.layers.map(({ layer, definition }) => ({ layer, definition }));
  return { body, layers: [...orderCharacterLayers(body, layers)] };
}

function animationStateForResident(resident: SimulatedResident): ResidentAnimationState {
  return resident.behavior.kind === 'walking' ? 'walk' : 'idle';
}

function animationSnapshotForResident(
  resident: SimulatedResident,
  elapsedMs: number,
): ResidentAnimationSnapshot {
  const idle = resident.behavior.kind === 'idle' ? resident.behavior : undefined;
  const passage = idle?.passage && passagePose(idle.passage, idle.remainingMs);
  const gesture = residentGesture(resident, elapsedMs);
  return {
    id: resident.id,
    position: resident.position,
    passage, gesture, unavailable: Boolean(passage),
    direction: passage ? (passage.leaving ? 'south' : 'north') : resident.direction,
    animationState: passage?.moving ? 'walk' : animationStateForResident(resident),
    elapsedMs,
  };
}

function animationSheetImage(
  definition: AssetDefinition,
  context: ResidentAnimationRenderContext,
): SkImage | undefined {
  return context.sheetImages.get(`${context.packId}:${definition.texturePath}`)
    ?? context.baseSheetImages.get(definition.texturePath);
}

function residentNodes(
  resident: ResidentRenderData,
  appearance: AppearanceResolution,
  textures: ReadonlyMap<string, Texture>,
  badgeFont: ReturnType<typeof Skia.Font>,
  animationSnapshot: ResidentAnimationSnapshot | undefined,
  animationContext: ResidentAnimationRenderContext,
  lifted: boolean,
  emotes: SkImage | null,
  focusedLabels: ReactNode[],
): ReactNode[] {
  const selectedComposition = characterLayers(appearance);
  const staticBody = selectedComposition.body;
  if (!staticBody || selectedComposition.layers.length === 0) return [];

  const resolvedAnimation = animationSnapshot
    ? resolveResidentAnimationFrames(
      animationContext.definitions,
      animationSnapshot.animationState,
      animationSnapshot.direction,
      animationSnapshot.elapsedMs,
      (assetId) => animationContext.registry.resolve(assetId).definition,
    )
    : undefined;
  const animatedComposition = resolvedAnimation && areResidentAnimationSheetsLoaded(
    resolvedAnimation,
    (texturePath) => Boolean(
      animationContext.sheetImages.get(`${animationContext.packId}:${texturePath}`)
      ?? animationContext.baseSheetImages.get(texturePath),
    ),
  ) ? resolvedAnimation : undefined;
  const orderedLayers = applyMatchingAnimationLayers(selectedComposition.layers, animatedComposition);
  const animationFrameDefinitions = new Map<string, AssetDefinition>();
  if (animatedComposition) {
    animationFrameDefinitions.set('body', animatedComposition.body);
    for (const [layer, definition] of animatedComposition.layerDefinitions) {
      animationFrameDefinitions.set(layer, definition);
    }
  }
  const animatedByLayer = new Map(
    orderedLayers.flatMap(({ layer, definition }) => {
      const animationDefinition = animationFrameDefinitions.get(layer);
      return animationDefinition?.id === definition.id ? [[layer, animationDefinition] as const] : [];
    }),
  );
  const body = orderedLayers.find(({ layer }) => layer === 'body')?.definition ?? staticBody;
  const bodyFrame = assetFrame(body);
  const passage = !lifted ? animationSnapshot?.passage : undefined;
  if (passage?.opacity === 0) return [];
  const { pose, reaction, beat } = !lifted && animationSnapshot ? animationSnapshot.gesture : { beat: 0 };
  const west = animationSnapshot?.direction === 'west';
  const special = animationContext.packId === 'limezu' ? gestureFrame(pose, west, beat) : undefined;
  const sway = pose === 'sway' ? Math.sin(beat / 260) : 0;
  const anchor = passage?.position ?? {
    x: resident.position.x + Math.round(sway * 1.5) + (pose === 'peek' ? 1 : 0),
    y: resident.position.y + (lifted ? -14 : pose === 'sit' ? -10 : pose === 'nod'
      ? Math.round(Math.sin(beat / 160)) : -Math.round(Math.abs(sway))),
  };
  const visibleBody = placeAsset(body, anchor, 1);
  const badgeLabel = resident.badgeLabel.trim();
  const showBadge = !passage && badgeLabel.length > 0 && resident.interactionEffect === 'focused';
  const measuredLabel = showBadge
    ? badgeFont.measureText(badgeLabel)
    : { x: 0, y: 0, width: 0, height: 0 };
  const decorations = residentDecorationLayout(visibleBody, measuredLabel, resident.interactionEffect === 'focused');
  const nodes: ReactNode[] = [
    <Oval
      key={`resident-shadow-${resident.id}`}
      x={anchor.x - bodyFrame.width * 0.45}
      y={(lifted ? resident.position.y : anchor.y) - 2}
      width={bodyFrame.width * 0.9}
      height={5}
      color="rgba(20,30,28,0.24)"
    />,
  ];

  if (decorations.focusedHalo && !passage) {
    nodes.push(
      <Circle
        key={`resident-focused-${resident.id}`}
        cx={decorations.focusedHalo.cx}
        cy={decorations.focusedHalo.cy}
        r={decorations.focusedHalo.radius}
        color={palette.accentText}
        style="stroke"
        strokeWidth={1.25}
      />,
    );
  }

  orderedLayers.forEach((layer, layerIndex) => {
    const animatedDefinition = animatedByLayer.get(layer.layer);
    const animationImage = animatedDefinition
      ? animationSheetImage(animatedDefinition, animationContext)
      : undefined;
    const texture = textures.get(layer.definition.id);
    const placement = layer.layer === 'body'
      ? placeAsset(body, anchor, 1)
      : placeCharacterLayer(body, layer.definition, anchor, 1);
    const sprite = makeSprite(
      animationImage ?? texture?.image ?? null,
      special ?? placement.source,
      placement.x,
      placement.y,
      1,
      `resident-${resident.id}-${resident.appearanceId}-${layer.layer}-${layerIndex}`,
    );
    if (sprite) nodes.push(sprite);
  });

  if (passage) {
    return [<Group key={'pass-' + resident.id} opacity={passage.opacity}
      clip={Skia.XYWHRect(anchor.x - 16, passage.clipTop, 32, 96)}>{nodes}</Group>];
  }
  if (pose === 'wave') {
    const side = west ? -1 : 1;
    const x = anchor.x + side * (7 + Math.round(Math.sin(beat / 90)));
    const y = anchor.y - 12 + Math.round(Math.cos(beat / 90));
    nodes.push(<Rect key={'sleeve-' + resident.id} x={anchor.x + side * 6 - 1.5}
      y={anchor.y - 12} width={3} height={5} color="#493d55" />,
      <Circle key={'wave-edge-' + resident.id} cx={x} cy={y} r={2.3} color="#493d55" />,
      <Circle key={'wave-' + resident.id} cx={x} cy={y} r={1.35} color="#fff2cf" />);
  }
  if (reaction && !showBadge) {
    const y = visibleBody.y + 2 - Math.min(2, Math.floor(beat / 160));
    const x = anchor.x;
    const key = 'mood-' + resident.id;
    if (reaction !== 'talk' && emotes) {
      const frame = { note: 6, heart: 0, blush: 9, hello: 3, sleep: 5, question: 2, spark: 10 }[reaction];
      nodes.push(makeSprite(emotes, { x: frame * 16, y: 0, width: 16, height: 16 }, x - 6, y - 7, 0.75, key));
    } else if (reaction === 'talk') {
      nodes.push(<RoundedRect key={key} x={x-7} y={y-4} width={14} height={8} r={3} color={palette.badge} />);
      for (let i = -1; i <= 1; i++) {
        nodes.push(<Circle key={key+i} cx={x+4*i} cy={y} r={1} color={palette.canvas} />);
      }
    }
  }
  if (showBadge) {
    focusedLabels.push(
      <RoundedRect
        key={`resident-badge-${resident.id}`}
        x={decorations.badge.x}
        y={decorations.badge.y}
        width={decorations.badge.width}
        height={decorations.badge.height}
        r={decorations.badge.height / 2}
        color={palette.badge}
      />,
      <Text
        key={`resident-badge-label-${resident.id}`}
        x={decorations.badge.textX}
        y={decorations.badge.textY}
        text={badgeLabel}
        font={badgeFont}
        color={palette.badgeText}
      />,
    );
  }
  return nodes;
}

function objectNode(command: Extract<DepthDrawCommand, { kind: 'object' }>, textures: ReadonlyMap<string, Texture>) {
  const { layer, object } = command;
  if (object.geometry.kind !== 'tile') return null;
  const texture = textures.get(object.geometry.assetId);
  return makeSpriteAtSize(
    texture?.image ?? null,
    texture?.definition,
    object.geometry.x,
    object.geometry.y,
    object.geometry.width,
    object.geometry.height,
    `object-${layer.id}-${object.id}`,
    object.geometry.transform,
  );
}

export interface CommunityMapRendererProps {
  readonly homeTrip?: { id: ResidentId; spawn: string; mode: 'enter' | 'exit' };
  readonly onHomeTripComplete?: () => void;
  readonly map: WorldMap;
  readonly registry: AssetRegistry;
  readonly packId: AssetPackId;
  readonly residents: readonly ResidentRenderData[];
  readonly camera: SharedValue<CameraState>;
  readonly viewport: CameraViewport;
  readonly groups?: ReadonlyMap<ResidentId, number>;
  readonly visitRequest?: { id: ResidentId; destination: number };
  readonly simulationActive?: boolean;
  readonly reduceMotion?: boolean;
  readonly initialResidentPositions?: ReadonlyMap<ResidentId, Vector2>;
  readonly residentDragPreview?: ResidentPositionUpdate | null;
  readonly residentPositionCommand?: ResidentPositionCommand | null;
  readonly onResidentPositionCommandApplied?: (command: ResidentPositionCommand) => void;
  readonly residentSummonRequest?: ResidentSummonRequest | null;
  readonly onResidentSummonRequestApplied?: (result: ResidentSummonResult) => void;
  readonly onResidentPositionsChange?: (positions: readonly ResidentPositionUpdate[]) => void;
}

/** Position-only update for display controls such as the demo focus buttons. */
export interface ResidentPositionUpdate {
  readonly id: ResidentId;
  readonly position: Vector2;
  readonly unavailable?: boolean;
}

export interface ResidentPositionCommand extends ResidentPositionUpdate {
  readonly requestId: number;
}

export interface ResidentSummonRequest {
  readonly id: ResidentId;
  readonly requestId: number;
}

export interface ResidentSummonResult extends ResidentSummonRequest {
  readonly position: Vector2 | null;
}

/** Draws only nearby tile cells and world content while batching each tile layer by texture. */
export function CommunityMapRenderer({
  map,
  registry,
  packId,
  residents,
  camera,
  viewport,
  groups,
  visitRequest,
  homeTrip,
  onHomeTripComplete,
  simulationActive = true,
  reduceMotion = false,
  initialResidentPositions,
  residentDragPreview,
  residentPositionCommand,
  residentSummonRequest,
  onResidentPositionCommandApplied,
  onResidentSummonRequestApplied,
  onResidentPositionsChange,
}: CommunityMapRendererProps) {
  const baseTextures = useTextures(registry, packId);
  const emotes = useAssetTexture(registry, packId, 'environment.emotes.sheet');
  const baseTexturePaths = useMemo(
    () => new Set([...baseTextures.values()].flatMap(({ definition }) => definition ? [definition.texturePath] : [])),
    [baseTextures],
  );
  const mapTextureCatalog = useMemo(
    () => createMapTextureCatalog(map, packId, registry, baseTexturePaths),
    [baseTexturePaths, map, packId, registry],
  );
  const activeMapTextureKeys = useMemo(
    () => new Set(mapTextureCatalog.sheets.map(({ cacheKey }) => cacheKey)),
    [mapTextureCatalog],
  );
  const [activeMapTextureImages, setActiveMapTextureImages] = useState<ReadonlyMap<string, SkImage>>(
    () => new Map(),
  );
  const currentMapTextureImages = useMemo(
    () => retainActiveTextureImages(activeMapTextureImages, activeMapTextureKeys),
    [activeMapTextureImages, activeMapTextureKeys],
  );
  useEffect(() => {
    setActiveMapTextureImages((current) => retainActiveTextureImages(current, activeMapTextureKeys));
  }, [activeMapTextureKeys]);
  const onMapTextureLoaded = useCallback((cacheKey: string, image: SkImage) => {
    textureCache.set(cacheKey, image);
    if (!activeMapTextureKeys.has(cacheKey)) return;
    setActiveMapTextureImages((current) => setActiveTextureImage(current, cacheKey, image));
  }, [activeMapTextureKeys]);
  const mapTextures = useMemo(
    () => addMapTextureAliases(
      baseTextures,
      mapTextureCatalog.requests,
      currentMapTextureImages,
      (cacheKey) => textureCache.get(cacheKey),
    ),
    [baseTextures, currentMapTextureImages, mapTextureCatalog],
  );
  const activeManifest = useMemo(() => registry.getActiveManifest(), [registry, packId]);
  const appearanceResolutions = useMemo(
    () => new Map(residents.map((resident) => [
      resident.id,
      resolveAppearance(resident.appearance, activeManifest),
    ] as const)),
    [activeManifest, residents],
  );
  const appearanceTextureSheets = useMemo(
    () => createResidentAppearanceTextureCatalog(packId, appearanceResolutions, mapTextures),
    [appearanceResolutions, mapTextures, packId],
  );
  const activeAppearanceTextureKeys = useMemo(
    () => new Set(appearanceTextureSheets.map(({ cacheKey }) => cacheKey)),
    [appearanceTextureSheets],
  );
  const [activeAppearanceTextureImages, setActiveAppearanceTextureImages] = useState<ReadonlyMap<string, SkImage>>(
    () => new Map(),
  );
  const currentAppearanceTextureImages = useMemo(
    () => retainActiveTextureImages(activeAppearanceTextureImages, activeAppearanceTextureKeys),
    [activeAppearanceTextureImages, activeAppearanceTextureKeys],
  );
  useEffect(() => {
    setActiveAppearanceTextureImages((current) => retainActiveTextureImages(current, activeAppearanceTextureKeys));
  }, [activeAppearanceTextureKeys]);
  const onAppearanceTextureLoaded = useCallback((cacheKey: string, image: SkImage) => {
    textureCache.set(cacheKey, image);
    if (!activeAppearanceTextureKeys.has(cacheKey)) return;
    setActiveAppearanceTextureImages((current) => setActiveTextureImage(current, cacheKey, image));
  }, [activeAppearanceTextureKeys]);
  const textures = useMemo(
    () => addResolvedAppearanceTextures(mapTextures, appearanceResolutions, packId, currentAppearanceTextureImages),
    [appearanceResolutions, currentAppearanceTextureImages, mapTextures, packId],
  );
  const animationDefinitions = useMemo(
    () => registry.getAnimationDefinitions(),
    [registry, packId],
  );
  const [animationSheetImages, setAnimationSheetImages] = useState<ReadonlyMap<string, SkImage>>(
    () => new Map(),
  );
  const onAnimationSheetLoaded = useCallback((cacheKey: string, image: SkImage) => {
    setAnimationSheetImages((current) => {
      if (current.get(cacheKey) === image) return current;
      const next = new Map(current);
      next.set(cacheKey, image);
      return next;
    });
  }, []);
  const baseSheetImages = useMemo(() => {
    const byPath = new Map<string, SkImage>();
    for (const { definition, image } of textures.values()) {
      if (definition && image) byPath.set(definition.texturePath, image);
    }
    return byPath;
  }, [textures]);
  const animationSheets = useMemo(() => {
    const staticTexturePaths = new Set(
      [...textures.values()].flatMap(({ definition }) => definition ? [definition.texturePath] : []),
    );
    return createAnimationTextureSheetCatalog(
      packId,
      animationDefinitions,
      (assetId) => registry.resolve(assetId).definition,
      staticTexturePaths,
    );
  }, [animationDefinitions, packId, registry, textures]);
  const animationRenderContext = useMemo<ResidentAnimationRenderContext>(() => ({
    packId,
    definitions: animationDefinitions,
    registry,
    baseSheetImages,
    sheetImages: animationSheetImages,
  }), [animationDefinitions, animationSheetImages, baseSheetImages, packId, registry]);
  const [renderCamera, setRenderCamera] = useState(camera.value);
  const [simulation] = useState(() => createCommunityResidentSimulation(
    map,
    residents.map(({ id }) => id),
    0x48415250,
    initialResidentPositions,
    residents
      .filter(({ interactionEffect }) => interactionEffect === 'focused')
      .map(({ id }) => id),
    groups,
  ));
  const simulationState = useRef<ResidentSimulationState>(simulation.state);
  useEffect(() => {
    if (!visitRequest || !simulation.context.life || reduceMotion) return;
    const state = simulationState.current;
    simulationState.current = {
      ...state,
      residents: state.residents.map(r => r.id === visitRequest.id && !(r.behavior.kind === 'idle' && r.behavior.passage)
        ? { ...r, exchange: undefined, behavior: { kind: 'idle', remainingMs: 0, requested: visitRequest.destination } }
        : r),
    };
  }, [visitRequest, simulation, reduceMotion]);
  const lastAppliedPositionCommandId = useRef<number | null>(null);
  const lastAppliedSummonRequestId = useRef<number | null>(null);
  const animationElapsedMs = useRef(0);
  const [residentSnapshots, setResidentSnapshots] = useState<readonly ResidentAnimationSnapshot[]>(
    () => simulation.state.residents.map((resident) => animationSnapshotForResident(resident, 0)),
  );
  // A scene shortcut starts at its authored apron. The same clock drives the door and the feet.
  useEffect(() => {
    if (!homeTrip) return;
    const door = simulation.context.life?.places.find(p => p.door?.returnSpawn === homeTrip.spawn)?.door;
    if (!door || reduceMotion) {
      onHomeTripComplete?.();
      return;
    }
    const duration = passageDuration(door);
    const state = simulationState.current;
    simulationState.current = {
      ...state,
      residents: state.residents.map(person => {
        if (person.id !== homeTrip.id) return person;
        return {
          ...person, position: door.approach, exchange: undefined,
          behavior: { kind: 'idle', remainingMs: duration, passage: { door, duration, mode: homeTrip.mode } },
        };
      }),
    };
    setResidentSnapshots(simulationState.current.residents.map(r => animationSnapshotForResident(r, animationElapsedMs.current)));
  }, [homeTrip, onHomeTripComplete, reduceMotion, simulation]);
  const badgeFont = useMemo(() => {
    const systemTypeface = Skia.FontMgr.System().matchFamilyStyle('sans-serif', FontStyle.Normal);
    return Skia.Font(systemTypeface, 6);
  }, []);
  const worldTransform = useDerivedValue(() => [
    { translateX: camera.value.translation.x },
    { translateY: camera.value.translation.y },
    { scale: camera.value.zoom },
  ]);
  const lastCameraSync = useSharedValue<CameraState | null>(null);
  const syncCamera = useCallback((next: CameraState) => setRenderCamera(next), []);

  useEffect(() => {
    onResidentPositionsChange?.(
      simulationState.current.residents.map(({ id, position, behavior }) =>
        ({ id, position, unavailable: behavior.kind === 'idle' && !!behavior.passage })),
    );
  }, [onResidentPositionsChange, simulation]);

  useAnimatedReaction(
    () => camera.value,
    (next) => {
      const last = lastCameraSync.value;
      // Cull in buffered steps. A jump always publishes, including its last frame.
      if (last && Math.abs(next.zoom / last.zoom - 1) < 0.035
        && Math.abs(next.translation.x - last.translation.x) < 48
        && Math.abs(next.translation.y - last.translation.y) < 48) return;
      lastCameraSync.value = next;
      runOnJS(syncCamera)(next);
    },
    [camera, lastCameraSync, syncCamera],
  );

  useEffect(() => {
    if (!residentPositionCommand || residentPositionCommand.requestId === lastAppliedPositionCommandId.current) return;
    lastAppliedPositionCommandId.current = residentPositionCommand.requestId;
    simulationState.current = relocateResident(
      simulationState.current,
      residentPositionCommand.id,
      residentPositionCommand.position,
    );
    const snapshots = simulationState.current.residents.map((resident) =>
      animationSnapshotForResident(resident, animationElapsedMs.current),
    );
    setResidentSnapshots(snapshots);
    onResidentPositionsChange?.(snapshots);
    onResidentPositionCommandApplied?.(residentPositionCommand);
  }, [onResidentPositionCommandApplied, onResidentPositionsChange, residentPositionCommand]);

  useEffect(() => {
    if (!residentSummonRequest || residentSummonRequest.requestId === lastAppliedSummonRequestId.current) return;
    lastAppliedSummonRequestId.current = residentSummonRequest.requestId;
    const application = summonResidentToPlaza(
      map,
      simulation.context,
      simulationState.current,
      residentSummonRequest.id,
    );
    simulationState.current = application.state;

    if (application.position) {
      const snapshots = application.state.residents.map((resident) =>
        animationSnapshotForResident(resident, animationElapsedMs.current),
      );
      setResidentSnapshots(snapshots);
      onResidentPositionsChange?.(snapshots);
    }

    onResidentSummonRequestApplied?.({
      id: residentSummonRequest.id,
      requestId: residentSummonRequest.requestId,
      position: application.position,
    });
  }, [map, onResidentPositionsChange, onResidentSummonRequestApplied, residentSummonRequest, simulation]);

  useEffect(() => {
    if (!simulationActive || simulation.state.residents.length === 0) return undefined;

    let previousFrame: number | null = null;

    let frameRequest = 0;
    const tick = (timestamp: number) => {
      if (previousFrame === null) {
        previousFrame = timestamp;

      } else {
        const elapsedMs = Math.min(
          Math.max(0, timestamp - previousFrame),
          MAX_SIMULATION_DELTA_MS,
        );
        if (elapsedMs < RESIDENT_RENDER_INTERVAL_MS) {
          frameRequest = requestAnimationFrame(tick);
          return;
        }
        previousFrame = timestamp;
        simulationState.current = simulateResidents(
          simulation.context,
          simulationState.current,
          elapsedMs,
        );
        animationElapsedMs.current += elapsedMs;
        const snapshots = simulationState.current.residents.map((resident) =>
          animationSnapshotForResident(resident, animationElapsedMs.current),
        );
        setResidentSnapshots(snapshots);
        onResidentPositionsChange?.(snapshots);
        if (homeTrip && !snapshots.some(s => s.id === homeTrip.id && s.passage)) onHomeTripComplete?.();
      }

      frameRequest = requestAnimationFrame(tick);
    };

    frameRequest = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameRequest);
  }, [homeTrip, onHomeTripComplete, onResidentPositionsChange, simulation, simulationActive]);

  const animationSnapshotById = useMemo(
    () => new Map(residentSnapshots.map((snapshot) => [snapshot.id, snapshot] as const)),
    [residentSnapshots],
  );
  const renderResidents = useMemo(() => {
    return residents.map((resident) => {
      const previewPosition = residentDragPreview?.id === resident.id
        ? residentDragPreview.position
        : undefined;
      const position = previewPosition ?? animationSnapshotById.get(resident.id)?.position ?? resident.position;
      return position === resident.position ? resident : { ...resident, position };
    });
  }, [residentDragPreview, residents, animationSnapshotById]);
  const distant = map.id === 'premium-community' && renderCamera.zoom < 0.45;
  // A renderer is keyed by scene and pack. Retain its small overview across visits.
  const [preview, setPreview] = useState<SkImage | null>(null);
  useEffect(() => {
    if (!distant || preview || mapTextureCatalog.requests.some(r => !mapTextures.get(r.requestedId)?.image)) return;
    setPreview(townOverview(map, mapTextures));
  }, [distant, map, mapTextureCatalog, mapTextures, preview]);
  const overview = distant ? preview : null;
  const bounds = useMemo(() => visibleBounds(renderCamera, viewport, map), [renderCamera, viewport, map]);

  const visibleMapPlan = useMemo(
    () => createSceneDrawPlan(distant ? [] : map.layers, [], bounds),
    [map.layers, bounds, distant],
  );
  const dynamicPlan = useMemo(
    () => {
      const people = createSceneDrawPlan([], renderResidents, bounds).worldCommands;
      const scenery = visibleMapPlan.worldCommands;
      const worldCommands: DepthDrawCommand[] = [];
      let index = 0;
      for (const person of people) {
        while (index < scenery.length && scenery[index]!.baseY <= person.baseY) worldCommands.push(scenery[index++]!);
        worldCommands.push(person);
      }
      while (index < scenery.length) worldCommands.push(scenery[index++]!);
      return { worldCommands, foregroundObjects: visibleMapPlan.foregroundObjects };
    },
    [visibleMapPlan, renderResidents, bounds],
  );
  const tileNodes = useMemo<ReactNode[]>(
    () => visibleMapPlan.tileLayers.flatMap((layer) => tileAtlases(layer, map, bounds, textures)),
    [visibleMapPlan.tileLayers, map, bounds, textures],
  );
  // Keep static sprite elements stable while residents change depth around them.
  const scenery = useMemo(() => {
    const nodes = new Map<number, ReactNode>();
    for (const command of visibleMapPlan.worldCommands) {
      if (command.kind === 'object') nodes.set(command.object.id, objectNode(command, textures));
    }
    return nodes;
  }, [visibleMapPlan, textures]);
  const worldNodes = useMemo<ReactNode[]>(
    () => {
      const nodes: ReactNode[] = [];
      const doors = new Map<number, NonNullable<ResidentAnimationSnapshot['passage']>>();
      for (const snapshot of animationSnapshotById.values()) {
        const pass = snapshot.passage;
        if (pass && pass.frame > 0 && pass.frame < 13) doors.set(pass.door.objectId, pass);
      }
      // Keep the selected name readable above neighboring conversations.
      const focusedLabels: ReactNode[] = [];
      for (const command of dynamicPlan.worldCommands) {
        if (command.kind === 'object') {
          const animationId = command.object.properties.animationId;
          const environmentAnimation = typeof animationId === 'string'
            ? ENVIRONMENT_ANIMATIONS[animationId]
            : undefined;
          if (packId === 'limezu'
            && (command.object.className === ENVIRONMENT_ANIMATION_OBJECT_CLASS || command.object.geometry.kind === 'tile')
            && command.object.geometry.kind !== 'point'
            && environmentAnimation) {
            nodes.push(
              <AnimatedEnvironmentSprite
                key={`environment-${map.id}-${command.object.id}`}
                animation={environmentAnimation}
                rectangle={command.object.geometry}
                registry={registry}
                packId={packId}
                camera={camera}
                viewport={viewport}
                active={simulationActive}
                reduceMotion={reduceMotion}
              />,
            );
            continue;
          }
          const node = scenery.get(command.object.id);
          if (node) nodes.push(node);
          const opening = doors.get(command.object.id);
          if (opening) {
            const { assetId, origin } = opening.door;
            const sheet = textures.get(assetId);
            if (sheet?.image && sheet.definition?.id === assetId) {
              const { width, height } = sheet.definition.dimensions;
              nodes.push(makeSprite(sheet.image, { x: opening.frame * width / 14, y: 0, width: width / 14, height },
                origin.x, origin.y, 1, 'door-' + command.object.id));
            }
          }
          continue;
        }
        // Do not flash the returning character outside on the initial scene mount.
        if (homeTrip?.mode === 'exit' && command.resident.id === homeTrip.id
          && !animationSnapshotById.get(homeTrip.id)?.passage) continue;
        if (distant) {
          const { id, position, interactionEffect } = command.resident;
          if (animationSnapshotById.get(id)?.passage?.opacity === 0) continue;
          nodes.push(<Circle key={id} cx={position.x} cy={position.y} r={interactionEffect === 'focused' ? 16 : 8}
            color={interactionEffect === 'focused' ? palette.selected : palette.badge} />);
          continue;
        }
        const appearance = appearanceResolutions.get(command.resident.id);
        if (!appearance) continue;
        nodes.push(...residentNodes(
          command.resident,
          appearance,
          textures,
          badgeFont,
          animationSnapshotById.get(command.resident.id),
          animationRenderContext,
          residentDragPreview?.id === command.resident.id,
          packId === 'limezu' ? emotes.image : null,
          focusedLabels,
        ));
      }
      nodes.push(...focusedLabels);
      return nodes;
    },
    [homeTrip, distant, emotes.image, scenery, residentDragPreview, animationRenderContext, animationSnapshotById, appearanceResolutions, camera, dynamicPlan.worldCommands, map.id, packId, reduceMotion, registry, simulationActive, textures, viewport, badgeFont],
  );
  const laneMarks = useMemo(() => {
    const streets = map.layers.find(l => l.name === 'Market streets');
    if (streets?.kind !== 'tile') return null;
    const lines: ReactNode[] = [];
    if (distant) return null;
    const firstX = Math.max(0, Math.floor(bounds.left / 16));
    const firstY = Math.max(0, Math.floor(bounds.top / 16));
    for (let row = firstY; row < Math.min(streets.rows, bounds.bottom / 16); row++) {
      for (let col = firstX; col < Math.min(streets.columns, bounds.right / 16); col++) {
        const i = row * streets.columns + col;
        if (!streets.cells[i]) continue;
        const horizontal = !streets.cells[i - streets.columns] && streets.cells[i + streets.columns];
        const vertical = col > 0 && !streets.cells[i - 1] && streets.cells[i + 1];
        if (horizontal && col % 2 === 0) lines.push(<Rect key={'h'+i} x={col*16} y={row*16+16} width={13} height={1} color="#eedbb0" />);
        if (vertical && row % 2 === 0) lines.push(<Rect key={'v'+i} x={col*16+16} y={row*16} width={1} height={13} color="#eedbb0" />);
      }
    }
    return lines;
  }, [map, bounds, distant]);
  const landing = residentDragPreview && walkableTileCenter(simulation.context.navigationGrid, residentDragPreview.position);
  const foregroundTileNodes = useMemo<ReactNode[]>(
    () => visibleMapPlan.foregroundTileLayers.flatMap((layer) => tileAtlases(layer, map, bounds, textures)),
    [visibleMapPlan.foregroundTileLayers, map, bounds, textures],
  );
  const foregroundNodes = useMemo<ReactNode[]>(
    () => dynamicPlan.foregroundObjects.flatMap((command) => command.kind === 'object' ? [objectNode(command, textures)] : []),
    [dynamicPlan.foregroundObjects, textures],
  );

  return (
    <>
      {mapTextureCatalog.sheets.map((sheet) => (
        <MapTextureSheetLoader
          key={sheet.cacheKey}
          sheet={sheet}
          activeImage={currentMapTextureImages.get(sheet.cacheKey)}
          onLoaded={onMapTextureLoaded}
        />
      ))}
      {appearanceTextureSheets.map((sheet) => (
        <ResidentAppearanceTextureLoader
          key={sheet.cacheKey}
          sheet={sheet}
          activeImage={currentAppearanceTextureImages.get(sheet.cacheKey)}
          onLoaded={onAppearanceTextureLoaded}
        />
      ))}
      {animationSheets.map((sheet) => (
        <AnimationTextureSheetLoader
          key={sheet.cacheKey}
          sheet={sheet}
          onLoaded={onAnimationSheetLoaded}
        />
      ))}
      <Canvas style={{ width: viewport.width, height: viewport.height }}>
        <Group transform={worldTransform}>
          <Rect x={0} y={0} width={map.bounds.width} height={map.bounds.height} color={palette.mapGrass} />
          {overview && <Image image={overview} x={0} y={0} width={map.bounds.width} height={map.bounds.height} fit="fill" sampling={PIXEL_SAMPLING} />}
          {tileNodes}
          {laneMarks}
          {worldNodes}
          {residentDragPreview && (
            <RoundedRect x={(landing ?? residentDragPreview.position).x - 8} y={(landing ?? residentDragPreview.position).y - 8}
              width={16} height={16} r={4} style="stroke" strokeWidth={2} color={landing ? palette.mint : palette.destructive} />
          )}
          {foregroundTileNodes}
          {foregroundNodes}
        </Group>
      </Canvas>
    </>
  );
}
