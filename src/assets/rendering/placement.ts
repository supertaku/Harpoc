import type { AssetDefinition, AssetPoint, AssetRectangle } from '../types';

export interface WorldAnchor extends AssetPoint {}

export interface SpritePlacement {
  readonly source: AssetRectangle;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface CharacterLayer {
  readonly layer: string;
  readonly definition: AssetDefinition;
}

export function assetFrame(definition: AssetDefinition): AssetRectangle {
  return definition.frame ?? {
    x: 0,
    y: 0,
    width: definition.dimensions.width,
    height: definition.dimensions.height,
  };
}

/** Places a source frame so its manifest anchor lands on the supplied world point. */
export function placeAsset(
  definition: AssetDefinition,
  worldAnchor: WorldAnchor,
  scale: number,
): SpritePlacement {
  const source = assetFrame(definition);
  const anchor = definition.anchor ?? { x: source.width / 2, y: source.height };
  return {
    source,
    x: worldAnchor.x - anchor.x * scale,
    y: worldAnchor.y - anchor.y * scale,
    width: source.width * scale,
    height: source.height * scale,
  };
}

/** Positions an outfit frame relative to the body's native top-left origin. */
export function placeCharacterLayer(
  body: AssetDefinition,
  layer: AssetDefinition,
  worldAnchor: WorldAnchor,
  scale: number,
): SpritePlacement {
  const source = assetFrame(layer);
  const bodySource = assetFrame(body);
  const bodyAnchor = body.anchor ?? { x: bodySource.width / 2, y: bodySource.height };
  const offset = layer.layerOffset ?? { x: 0, y: 0 };
  return {
    source,
    x: worldAnchor.x + (offset.x - bodyAnchor.x) * scale,
    y: worldAnchor.y + (offset.y - bodyAnchor.y) * scale,
    width: source.width * scale,
    height: source.height * scale,
  };
}

/** Orders character parts by the body's declared draw order, keeping unknown slots last. */
export function orderCharacterLayers(
  body: AssetDefinition,
  layers: readonly CharacterLayer[],
): readonly CharacterLayer[] {
  const order = body.layerOrder ?? [];
  const rank = new Map(order.map((layer, index) => [layer, index]));
  return layers
    .map((layer, index) => ({ layer, index, rank: rank.get(layer.layer) ?? Number.MAX_SAFE_INTEGER }))
    .sort((left, right) => left.rank - right.rank || left.index - right.index)
    .map(({ layer }) => layer);
}
