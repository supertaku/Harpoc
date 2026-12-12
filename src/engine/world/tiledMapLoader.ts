import type {
  TileTransform,
  WorldLayer,
  WorldMap,
  WorldObject,
  WorldObjectGeometry,
  WorldPropertyValue,
  WorldTileCell,
} from '../../contracts/world-map';

type JsonObject = Record<string, unknown>;

const FLIP_HORIZONTAL = 0x80000000;
const FLIP_VERTICAL = 0x40000000;
const FLIP_DIAGONAL = 0x20000000;
const HEXAGONAL_ROTATION = 0x10000000;
const GID_MASK = 0x0fffffff;

interface Tileset {
  readonly firstGid: number;
  readonly name: string;
  readonly tileWidth: number;
  readonly tileHeight: number;
  readonly tileCount: number | undefined;
  readonly objectAlignment: string;
  readonly assets: ReadonlyMap<number, string>;
}

interface ResolvedTile {
  readonly assetId: string;
  readonly tileset: Tileset;
}

/** An invalid or unsupported feature in finite orthogonal Tiled JSON. */
export class TiledMapLoadError extends Error {
  readonly path: string;

  constructor(path: string, message: string) {
    super(`Tiled map ${path}: ${message}`);
    this.name = 'TiledMapLoadError';
    this.path = path;
  }
}

/** Normalizes a finite orthogonal Tiled JSON map into renderer-facing world geometry. */
export function loadTiledMap(input: unknown): WorldMap {
  const map = record(input, '$');
  if (map.orientation !== 'orthogonal') {
    throw new TiledMapLoadError('$.orientation', `unsupported orientation ${JSON.stringify(map.orientation)}; expected "orthogonal"`);
  }
  if (map.infinite === true) {
    throw new TiledMapLoadError('$.infinite', 'infinite/chunked maps are unsupported');
  }
  if (map.infinite !== undefined && map.infinite !== false) {
    throw new TiledMapLoadError('$.infinite', 'expected a boolean');
  }

  const id = stringValue(map.name, '$.name');
  if (!id.trim()) throw new TiledMapLoadError('$.name', 'expected a non-empty map name');
  const columns = positiveInteger(map.width, '$.width');
  const rows = positiveInteger(map.height, '$.height');
  const tileWidth = positiveInteger(map.tilewidth, '$.tilewidth');
  const tileHeight = positiveInteger(map.tileheight, '$.tileheight');
  if (!Number.isSafeInteger(columns * tileWidth) || !Number.isSafeInteger(rows * tileHeight)) {
    throw new TiledMapLoadError('$', 'map pixel bounds exceed the safe integer range');
  }
  const tilesets = readTilesets(map.tilesets);
  const layersInput = array(map.layers, '$.layers');

  const layers: WorldLayer[] = layersInput.map((value, order) => {
    const path = `$.layers[${order}]`;
    const layer = record(value, path);
    const layerType = stringValue(layer.type, `${path}.type`);
    const layerId = nonNegativeInteger(layer.id, `${path}.id`);
    const name = stringValue(layer.name, `${path}.name`);
    const visible = optionalBoolean(layer.visible, true, `${path}.visible`);
    validateLayerOffset(layer, path);

    if (layerType === 'tilelayer') {
      return readTileLayer(layer, path, layerId, name, order, visible, columns, rows, tilesets);
    }
    if (layerType === 'objectgroup') {
      return readObjectLayer(layer, path, layerId, name, order, visible, tilesets);
    }
    throw new TiledMapLoadError(`${path}.type`, `unsupported layer type ${JSON.stringify(layerType)}; only tilelayer and objectgroup are supported`);
  });

  return {
    id,
    columns,
    rows,
    tileSize: { x: tileWidth, y: tileHeight },
    bounds: { x: 0, y: 0, width: columns * tileWidth, height: rows * tileHeight },
    layers,
  };
}

function readTilesets(input: unknown): readonly Tileset[] {
  const entries = array(input, '$.tilesets');
  const tilesets = entries.map((value, index): Tileset => {
    const path = `$.tilesets[${index}]`;
    const raw = record(value, path);
    if (raw.source !== undefined) {
      throw new TiledMapLoadError(`${path}.source`, 'external TSX tilesets are unsupported; embed the tileset in the map JSON');
    }

    const firstGid = positiveInteger(raw.firstgid, `${path}.firstgid`);
    const name = stringValue(raw.name, `${path}.name`);
    const tileWidth = positiveInteger(raw.tilewidth, `${path}.tilewidth`);
    const tileHeight = positiveInteger(raw.tileheight, `${path}.tileheight`);
    const tileCount = raw.tilecount === undefined ? undefined : positiveInteger(raw.tilecount, `${path}.tilecount`);
    const objectAlignment = raw.objectalignment === undefined
      ? 'unspecified'
      : stringValue(raw.objectalignment, `${path}.objectalignment`);
    if (!ALIGNMENT_ANCHORS[objectAlignment]) {
      throw new TiledMapLoadError(`${path}.objectalignment`, `unsupported tile object alignment ${JSON.stringify(objectAlignment)}`);
    }

    const tileRecords = raw.tiles === undefined ? [] : array(raw.tiles, `${path}.tiles`);
    const assets = new Map<number, string>();
    tileRecords.forEach((tileValue, tileIndex) => {
      const tilePath = `${path}.tiles[${tileIndex}]`;
      const tile = record(tileValue, tilePath);
      const localId = nonNegativeInteger(tile.id, `${tilePath}.id`);
      if (tileCount !== undefined && localId >= tileCount) {
        throw new TiledMapLoadError(`${tilePath}.id`, `tile id ${localId} is outside tilecount ${tileCount}`);
      }
      if (assets.has(localId)) throw new TiledMapLoadError(`${tilePath}.id`, `duplicate tile id ${localId}`);
      const properties = readProperties(tile.properties, `${tilePath}.properties`);
      const assetId = properties.assetId;
      if (typeof assetId !== 'string' || !assetId.trim()) {
        throw new TiledMapLoadError(`${tilePath}.properties`, 'each tile must define a non-empty string "assetId" property');
      }
      assets.set(localId, assetId);
    });

    return { firstGid, name, tileWidth, tileHeight, tileCount, objectAlignment, assets };
  }).sort((left, right) => left.firstGid - right.firstGid);

  for (let index = 1; index < tilesets.length; index += 1) {
    const previous = tilesets[index - 1];
    const current = tilesets[index];
    if (previous.firstGid === current.firstGid) {
      throw new TiledMapLoadError('$.tilesets', `duplicate firstgid ${current.firstGid}`);
    }
    if (previous.tileCount !== undefined && previous.firstGid + previous.tileCount > current.firstGid) {
      throw new TiledMapLoadError('$.tilesets', `tileset "${previous.name}" overlaps the firstgid range of "${current.name}"`);
    }
  }

  return tilesets;
}

function readTileLayer(
  layer: JsonObject,
  path: string,
  id: number,
  name: string,
  order: number,
  visible: boolean,
  columns: number,
  rows: number,
  tilesets: readonly Tileset[],
) {
  if (layer.chunks !== undefined) {
    throw new TiledMapLoadError(`${path}.chunks`, 'chunked/infinite tile layers are unsupported');
  }
  if (layer.encoding !== undefined && layer.encoding !== '') {
    const encoding = stringValue(layer.encoding, `${path}.encoding`);
    if (encoding === 'base64') throw new TiledMapLoadError(`${path}.encoding`, 'base64 tile-layer data is unsupported; use numeric JSON GIDs');
    throw new TiledMapLoadError(`${path}.encoding`, `unsupported tile-layer encoding ${JSON.stringify(encoding)}; use numeric JSON GIDs`);
  }
  if (layer.compression !== undefined && layer.compression !== null && layer.compression !== '') {
    throw new TiledMapLoadError(`${path}.compression`, 'compressed tile-layer data is unsupported');
  }

  const layerColumns = layer.width === undefined ? columns : positiveInteger(layer.width, `${path}.width`);
  const layerRows = layer.height === undefined ? rows : positiveInteger(layer.height, `${path}.height`);
  if (layerColumns !== columns || layerRows !== rows) {
    throw new TiledMapLoadError(path, `finite tile layer dimensions ${layerColumns}x${layerRows} must match map dimensions ${columns}x${rows}`);
  }
  const data = array(layer.data, `${path}.data`);
  const expectedCells = columns * rows;
  if (data.length !== expectedCells) {
    throw new TiledMapLoadError(`${path}.data`, `expected ${expectedCells} row-major numeric GIDs, received ${data.length}`);
  }

  const cells = data.map((value, index): WorldTileCell | null => {
    const dataPath = `${path}.data[${index}]`;
    const rawGid = gidValue(value, dataPath);
    const resolved = resolveGid(rawGid, tilesets, dataPath);
    if (!resolved) return null;
    return { assetId: resolved.assetId, ...resolved.transform };
  });

  return { kind: 'tile' as const, id, name, order, visible, columns, rows, cells };
}

function readObjectLayer(
  layer: JsonObject,
  path: string,
  id: number,
  name: string,
  order: number,
  visible: boolean,
  tilesets: readonly Tileset[],
) {
  const objectsInput = array(layer.objects, `${path}.objects`);
  const objects = objectsInput.map((value, objectOrder): WorldObject => {
    const objectPath = `${path}.objects[${objectOrder}]`;
    const raw = record(value, objectPath);
    const objectId = nonNegativeInteger(raw.id, `${objectPath}.id`);
    const objectName = raw.name === undefined ? '' : stringValue(raw.name, `${objectPath}.name`);
    const className = raw.class !== undefined
      ? stringValue(raw.class, `${objectPath}.class`)
      : raw.type !== undefined
        ? stringValue(raw.type, `${objectPath}.type`)
        : '';
    const x = finiteNumber(raw.x, `${objectPath}.x`);
    const y = finiteNumber(raw.y, `${objectPath}.y`);
    const properties = readProperties(raw.properties, `${objectPath}.properties`);
    const rotation = raw.rotation === undefined ? 0 : finiteNumber(raw.rotation, `${objectPath}.rotation`);
    if (rotation !== 0) throw new TiledMapLoadError(`${objectPath}.rotation`, 'rotated objects are unsupported by axis-aligned world geometry');
    if (raw.ellipse === true || raw.polygon !== undefined || raw.polyline !== undefined || raw.text !== undefined) {
      throw new TiledMapLoadError(objectPath, 'ellipse, polygon, polyline, and text objects are unsupported; use a point, rectangle, or tile object');
    }
    if (raw.template !== undefined) {
      throw new TiledMapLoadError(`${objectPath}.template`, 'external object templates are unsupported');
    }
    if (raw.visible !== undefined && raw.visible !== true) {
      throw new TiledMapLoadError(`${objectPath}.visible`, 'hidden object instances are unsupported by the world object contract');
    }

    let geometry: WorldObjectGeometry;
    if (raw.gid !== undefined) {
      const rawGid = gidValue(raw.gid, `${objectPath}.gid`);
      const resolved = resolveGid(rawGid, tilesets, `${objectPath}.gid`);
      if (!resolved) throw new TiledMapLoadError(`${objectPath}.gid`, 'tile object cannot use empty GID 0');
      const width = optionalPositiveNumber(raw.width, resolved.tileset.tileWidth, `${objectPath}.width`);
      const height = optionalPositiveNumber(raw.height, resolved.tileset.tileHeight, `${objectPath}.height`);
      const [anchorX, anchorY] = ALIGNMENT_ANCHORS[resolved.tileset.objectAlignment];
      geometry = {
        kind: 'tile',
        x: x - width * anchorX,
        y: y - height * anchorY,
        width,
        height,
        assetId: resolved.assetId,
        transform: resolved.transform,
      };
    } else if (raw.point === true) {
      geometry = { kind: 'point', x, y };
    } else {
      if (raw.point !== undefined && raw.point !== false) {
        throw new TiledMapLoadError(`${objectPath}.point`, 'expected a boolean');
      }
      const width = positiveNumber(raw.width, `${objectPath}.width`);
      const height = positiveNumber(raw.height, `${objectPath}.height`);
      geometry = { kind: 'rectangle', x, y, width, height };
    }

    return { id: objectId, name: objectName, className, order: objectOrder, geometry, properties };
  });

  return { kind: 'object' as const, id, name, order, visible, objects };
}

const ALIGNMENT_ANCHORS: Readonly<Record<string, readonly [number, number]>> = {
  unspecified: [0, 1],
  topleft: [0, 0],
  top: [0.5, 0],
  topright: [1, 0],
  left: [0, 0.5],
  center: [0.5, 0.5],
  right: [1, 0.5],
  bottomleft: [0, 1],
  bottom: [0.5, 1],
  bottomright: [1, 1],
};

function resolveGid(rawGid: number, tilesets: readonly Tileset[], path: string): (ResolvedTile & { readonly transform: TileTransform }) | null {
  const unsigned = rawGid >>> 0;
  const hasHorizontal = (unsigned & FLIP_HORIZONTAL) !== 0;
  const hasVertical = (unsigned & FLIP_VERTICAL) !== 0;
  const hasDiagonal = (unsigned & FLIP_DIAGONAL) !== 0;
  if ((unsigned & HEXAGONAL_ROTATION) !== 0) {
    throw new TiledMapLoadError(path, 'hexagonal 120-degree rotation flag is unsupported for orthogonal maps');
  }
  const gid = unsigned & GID_MASK;
  if (gid === 0) {
    if (hasHorizontal || hasVertical || hasDiagonal) {
      throw new TiledMapLoadError(path, 'empty GID 0 cannot carry transform flags');
    }
    return null;
  }

  let tileset: Tileset | undefined;
  for (const candidate of tilesets) {
    if (candidate.firstGid > gid) break;
    tileset = candidate;
  }
  if (!tileset) throw new TiledMapLoadError(path, `unmapped GID ${gid}; no tileset firstgid covers it`);

  const localId = gid - tileset.firstGid;
  if (tileset.tileCount !== undefined && localId >= tileset.tileCount) {
    throw new TiledMapLoadError(path, `unmapped GID ${gid}; local tile ${localId} exceeds tileset "${tileset.name}"`);
  }
  const assetId = tileset.assets.get(localId);
  if (!assetId) throw new TiledMapLoadError(path, `unmapped GID ${gid}; tileset "${tileset.name}" tile ${localId} has no assetId`);

  return {
    assetId,
    tileset,
    transform: {
      flipHorizontal: hasHorizontal,
      flipVertical: hasVertical,
      flipDiagonal: hasDiagonal,
    },
  };
}

function readProperties(input: unknown, path: string): Readonly<Record<string, WorldPropertyValue>> {
  if (input === undefined) return {};
  const entries = array(input, path);
  const result = Object.create(null) as Record<string, WorldPropertyValue>;
  entries.forEach((entryValue, index) => {
    const propertyPath = `${path}[${index}]`;
    const entry = record(entryValue, propertyPath);
    const name = stringValue(entry.name, `${propertyPath}.name`);
    if (!name.trim()) throw new TiledMapLoadError(`${propertyPath}.name`, 'expected a non-empty property name');
    if (Object.prototype.hasOwnProperty.call(result, name)) {
      throw new TiledMapLoadError(`${propertyPath}.name`, `duplicate property ${JSON.stringify(name)}`);
    }
    const type = stringValue(entry.type, `${propertyPath}.type`);
    const value = entry.value;
    if (type === 'string' && typeof value === 'string') {
      result[name] = value;
    } else if ((type === 'int' || type === 'float') && typeof value === 'number' && Number.isFinite(value)) {
      result[name] = value;
    } else if (type === 'bool' && typeof value === 'boolean') {
      result[name] = value;
    } else if (type === 'string' || type === 'int' || type === 'float' || type === 'bool') {
      throw new TiledMapLoadError(`${propertyPath}.value`, `value does not match supported Tiled property type "${type}"`);
    } else {
      throw new TiledMapLoadError(`${propertyPath}.type`, `unsupported property type ${JSON.stringify(type)}; supported types are string, int, float, and bool`);
    }
  });
  return result;
}

function validateLayerOffset(layer: JsonObject, path: string): void {
  for (const key of ['x', 'y', 'offsetx', 'offsety'] as const) {
    if (layer[key] === undefined) continue;
    const value = finiteNumber(layer[key], `${path}.${key}`);
    if (value !== 0) throw new TiledMapLoadError(`${path}.${key}`, 'nonzero layer offsets are unsupported by the world layer contract');
  }
}

function record(value: unknown, path: string): JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new TiledMapLoadError(path, 'expected an object');
  }
  return value as JsonObject;
}

function array(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) throw new TiledMapLoadError(path, 'expected an array');
  return value;
}

function stringValue(value: unknown, path: string): string {
  if (typeof value !== 'string') throw new TiledMapLoadError(path, 'expected a string');
  return value;
}

function finiteNumber(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TiledMapLoadError(path, 'expected a finite number');
  }
  return value;
}

function positiveNumber(value: unknown, path: string): number {
  const result = finiteNumber(value, path);
  if (result <= 0) throw new TiledMapLoadError(path, 'expected a positive number');
  return result;
}

function optionalPositiveNumber(value: unknown, fallback: number, path: string): number {
  return value === undefined || value === null ? fallback : positiveNumber(value, path);
}

function positiveInteger(value: unknown, path: string): number {
  const result = positiveNumber(value, path);
  if (!Number.isSafeInteger(result)) throw new TiledMapLoadError(path, 'expected a positive safe integer');
  return result;
}

function nonNegativeInteger(value: unknown, path: string): number {
  const result = finiteNumber(value, path);
  if (!Number.isSafeInteger(result) || result < 0) {
    throw new TiledMapLoadError(path, 'expected a non-negative safe integer');
  }
  return result;
}

function gidValue(value: unknown, path: string): number {
  const result = finiteNumber(value, path);
  if (!Number.isInteger(result) || result < 0 || result > 0xffffffff) {
    throw new TiledMapLoadError(path, 'expected an unsigned 32-bit integer GID');
  }
  return result;
}

function optionalBoolean(value: unknown, fallback: boolean, path: string): boolean {
  if (value === undefined) return fallback;
  if (typeof value !== 'boolean') throw new TiledMapLoadError(path, 'expected a boolean');
  return value;
}
