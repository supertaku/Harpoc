import type { ResidentRenderData } from '../../contracts/resident-rendering';
import type {
  TileTransform,
  WorldLayer,
  WorldObject,
  WorldObjectLayer,
  WorldTileLayer,
} from '../../contracts/world-map';
import { ENVIRONMENT_ANIMATION_OBJECT_CLASS } from '../animation/environmentAnimations';

export interface RenderBounds {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export type DepthDrawCommand =
  | {
      readonly kind: 'object';
      readonly layer: WorldObjectLayer;
      readonly object: WorldObject;
      readonly baseY: number;
      readonly sourceLayerOrder: number;
      readonly sourceItemOrder: number;
      readonly stableId: string;
    }
  | {
      readonly kind: 'resident';
      readonly resident: ResidentRenderData;
      readonly baseY: number;
      readonly sourceLayerOrder: number;
      readonly sourceItemOrder: number;
      readonly stableId: string;
    };

export interface SceneDrawPlan {
  /** Visible non-foreground tile layers in original Tiled layer order. */
  readonly tileLayers: readonly WorldTileLayer[];
  /** Tile objects and residents depth-sorted together. */
  readonly worldCommands: readonly DepthDrawCommand[];
  /** Visible foreground tile layers in original Tiled layer order. */
  readonly foregroundTileLayers: readonly WorldTileLayer[];
  /** Visible foreground tile objects depth-sorted by base Y. */
  readonly foregroundObjects: readonly DepthDrawCommand[];
}

export interface TransformedTileSprite {
  readonly assetId: string;
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly source: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly transform: TileTransform;
}

export interface TransformedTileBatch {
  readonly assetId: string;
  readonly transform: TileTransform;
  readonly sprites: readonly TransformedTileSprite[];
}

function isForeground(layer: WorldLayer): boolean {
  return layer.name.toLowerCase().includes('foreground');
}

function isVisible(bounds: RenderBounds | undefined, x: number, y: number, width = 0, height = 0): boolean {
  return !bounds || (
    x + width >= bounds.left
    && x <= bounds.right
    && y + height >= bounds.top
    && y <= bounds.bottom
  );
}

function compareDepth(left: DepthDrawCommand, right: DepthDrawCommand): number {
  return left.baseY - right.baseY
    || left.sourceLayerOrder - right.sourceLayerOrder
    || left.sourceItemOrder - right.sourceItemOrder
    || (left.stableId < right.stableId ? -1 : left.stableId > right.stableId ? 1 : 0);
}

function objectCommand(layer: WorldObjectLayer, object: WorldObject): DepthDrawCommand | null {
  const { geometry } = object;
  const isAnimationRectangle = geometry.kind === 'rectangle'
    && object.className === ENVIRONMENT_ANIMATION_OBJECT_CLASS
    && typeof object.properties.animationId === 'string';
  if (geometry.kind !== 'tile' && !isAnimationRectangle) return null;
  // Roof fixtures sort with their building, even though their own feet are much higher.
  const offset = typeof object.properties.depthOffset === 'number' ? object.properties.depthOffset : 0;
  return {
    kind: 'object',
    layer,
    object,
    baseY: object.className === 'ground-detail' || object.className === 'crossing' ? -1 : geometry.y + geometry.height + offset,
    sourceLayerOrder: layer.order,
    sourceItemOrder: object.order,
    stableId: `object-${layer.id}-${object.id}`,
  };
}

/** Creates the deterministic, cull-aware composition order for a visible map scene. */
export function createSceneDrawPlan(
  layers: readonly WorldLayer[],
  residents: readonly ResidentRenderData[],
  bounds?: RenderBounds,
): SceneDrawPlan {
  const orderedLayers = [...layers].filter((layer) => layer.visible).sort((left, right) => left.order - right.order);
  const tileLayers: WorldTileLayer[] = [];
  const foregroundTileLayers: WorldTileLayer[] = [];
  const worldCommands: DepthDrawCommand[] = [];
  const foregroundObjects: DepthDrawCommand[] = [];

  for (const layer of orderedLayers) {
    if (layer.kind === 'tile') {
      if (!isForeground(layer)) tileLayers.push(layer);
      else foregroundTileLayers.push(layer);
      continue;
    }

    for (const object of layer.objects) {
      const command = objectCommand(layer, object);
      if (!command || (object.geometry.kind !== 'tile' && object.geometry.kind !== 'rectangle')) continue;
      if (!isVisible(
        bounds,
        object.geometry.x,
        object.geometry.y,
        object.geometry.width,
        object.geometry.height,
      )) continue;
      if (isForeground(layer)) foregroundObjects.push(command);
      else worldCommands.push(command);
    }
  }

  residents.forEach((resident) => {
    if (!isVisible(bounds, resident.position.x, resident.position.y)) return;
    worldCommands.push({
      kind: 'resident',
      resident,
      baseY: resident.position.y,
      sourceLayerOrder: Number.MAX_SAFE_INTEGER,
      sourceItemOrder: 0,
      stableId: `resident-${resident.id}`,
    });
  });

  worldCommands.sort(compareDepth);
  foregroundObjects.sort(compareDepth);

  return { tileLayers, worldCommands, foregroundTileLayers, foregroundObjects };
}

function transformKey(transform: TileTransform): string {
  return `${Number(transform.flipHorizontal)}${Number(transform.flipVertical)}${Number(transform.flipDiagonal)}`;
}

/** Groups transformed cells once per texture and Tiled transform, independent of cell count. */
export function groupTransformedTileSprites(
  sprites: readonly TransformedTileSprite[],
): readonly TransformedTileBatch[] {
  const batches = new Map<string, { assetId: string; transform: TileTransform; sprites: TransformedTileSprite[] }>();
  for (const sprite of sprites) {
    const key = `${sprite.assetId}:${transformKey(sprite.transform)}`;
    const current = batches.get(key);
    if (current) {
      current.sprites.push(sprite);
    } else {
      batches.set(key, { assetId: sprite.assetId, transform: sprite.transform, sprites: [sprite] });
    }
  }
  return [...batches.values()];
}

export type TileTextureCorner = readonly [number, number];

/** Source UV corners sampled at destination TL, TR, BR, BL after the Tiled flips. */
export function tileTextureCorners(transform: TileTransform): readonly TileTextureCorner[] {
  const { flipHorizontal: h, flipVertical: v, flipDiagonal: d } = transform;
  if (!d) {
    if (h && v) return [[1, 1], [0, 1], [0, 0], [1, 0]];
    if (h) return [[1, 0], [0, 0], [0, 1], [1, 1]];
    if (v) return [[0, 1], [1, 1], [1, 0], [0, 0]];
    return [[0, 0], [1, 0], [1, 1], [0, 1]];
  }
  if (h && v) return [[1, 1], [1, 0], [0, 0], [0, 1]];
  if (h) return [[0, 1], [0, 0], [1, 0], [1, 1]];
  if (v) return [[1, 0], [1, 1], [0, 1], [0, 0]];
  return [[0, 0], [0, 1], [1, 1], [1, 0]];
}
