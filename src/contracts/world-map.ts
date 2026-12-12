import type { Vector2 } from './world';

/** Axis-aligned rectangle measured in Tiled map pixels. */
export interface WorldBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/**
 * Camera transform convention: screen = mapPixel * zoom + translation.
 * Translation is in screen layout pixels; zoom is screen pixels per map pixel.
 */
export interface CameraState {
  readonly translation: Vector2;
  readonly zoom: number;
}

export interface CameraViewport {
  /** Width and height in screen layout pixels. */
  readonly width: number;
  readonly height: number;
}

export interface TileTransform {
  readonly flipHorizontal: boolean;
  readonly flipVertical: boolean;
  readonly flipDiagonal: boolean;
}

export interface WorldTileCell extends TileTransform {
  readonly assetId: string;
}

export interface WorldTileLayer {
  readonly kind: 'tile';
  readonly id: number;
  readonly name: string;
  readonly order: number;
  readonly visible: boolean;
  readonly columns: number;
  readonly rows: number;
  /** Row-major cells; null means that no tile is present. */
  readonly cells: readonly (WorldTileCell | null)[];
}

export type WorldObjectGeometry =
  | { readonly kind: 'point'; readonly x: number; readonly y: number }
  | { readonly kind: 'rectangle'; readonly x: number; readonly y: number; readonly width: number; readonly height: number }
  | {
      readonly kind: 'tile';
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
      readonly assetId: string;
      readonly transform: TileTransform;
    };

export type WorldPropertyValue = string | number | boolean;

export interface WorldObject {
  readonly id: number;
  readonly name: string;
  readonly className: string;
  readonly order: number;
  /** Object geometry coordinates and sizes are measured in Tiled map pixels. */
  readonly geometry: WorldObjectGeometry;
  readonly properties: Readonly<Record<string, WorldPropertyValue>>;
}

export interface WorldObjectLayer {
  readonly kind: 'object';
  readonly id: number;
  readonly name: string;
  readonly order: number;
  readonly visible: boolean;
  readonly objects: readonly WorldObject[];
}

export type WorldLayer = WorldTileLayer | WorldObjectLayer;

/** Renderer-facing map contract; Tiled GIDs and tileset metadata stay in the loader. */
export interface WorldMap {
  readonly id: string;
  readonly columns: number;
  readonly rows: number;
  /** Native Tiled tile dimensions in map pixels. */
  readonly tileSize: Vector2;
  /** Must be { x: 0, y: 0, width: columns * tileSize.x, height: rows * tileSize.y }. */
  readonly bounds: WorldBounds;
  readonly layers: readonly WorldLayer[];
}
