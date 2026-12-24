import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePngRgba, encodePngRgba } from './pngRgbaCrop.mjs';

const RESOLUTION = 4;
const VERSION = '1';
const OUTPUT = 'assets/generated/character-hd';
const MODULE = 'src/assets/premiumCharacterHdBundle.ts';
const MAX_TEXTURE_BYTES = 16 * 1024 * 1024;

// Double the sprite with Scale2x. Orthogonal lines and isolated detail pixels
// survive intact, while matching colours along diagonals round their corners.
function scale2x(source, width, height) {
  const scaled = new Uint32Array(width * height * 4);
  const stride = width * 2;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      const center = source[index];
      const north = y > 0 ? source[index - width] : center;
      const west = x > 0 ? source[index - 1] : center;
      const east = x + 1 < width ? source[index + 1] : center;
      const south = y + 1 < height ? source[index + width] : center;
      const corners =
        north !== south && west !== east
          ? [
              west === north ? west : center,
              north === east ? east : center,
              west === south ? west : center,
              south === east ? east : center,
            ]
          : [center, center, center, center];
      const offset = y * 2 * stride + x * 2;
      scaled[offset] = corners[0];
      scaled[offset + 1] = corners[1];
      scaled[offset + stride] = corners[2];
      scaled[offset + stride + 1] = corners[3];
    }
  }
  return scaled;
}

// Subtle tonal interpolation inside a single opaque surface. Its bounded
// colour distance preserves eyes, outlines, fabric patterns and alpha edges.
function shadeInterior(source, width, height) {
  const pixels = Buffer.from(source);
  for (let y = 1; y + 1 < height; y += 1) {
    for (let x = 1; x + 1 < width; x += 1) {
      const i = (y * width + x) * 4;
      if (source[i + 3] !== 255) continue;
      let r = source[i] * 4,
        g = source[i + 1] * 4,
        b = source[i + 2] * 4,
        weight = 4;
      for (const neighbor of [i - width * 4, i - 4, i + 4, i + width * 4]) {
        if (source[neighbor + 3] !== 255) continue;
        if (
          Math.max(
            Math.abs(source[neighbor] - source[i]),
            Math.abs(source[neighbor + 1] - source[i + 1]),
            Math.abs(source[neighbor + 2] - source[i + 2]),
          ) > 28
        )
          continue;
        r += source[neighbor];
        g += source[neighbor + 1];
        b += source[neighbor + 2];
        weight += 1;
      }
      pixels[i] = Math.round(r / weight);
      pixels[i + 1] = Math.round(g / weight);
      pixels[i + 2] = Math.round(b / weight);
    }
  }
  return pixels;
}

function framePixels(image, frame) {
  const pixels = new Uint32Array(frame.width * frame.height);
  for (let y = 0; y < frame.height; y += 1) {
    for (let x = 0; x < frame.width; x += 1) {
      const rgba = image.pixels.readUInt32LE(((frame.y + y) * image.width + frame.x + x) * 4);
      // PNGs can store hidden RGB values for transparent pixels. Normalizing
      // them keeps diagonal decisions and edges independent of that data.
      pixels[y * frame.width + x] = rgba >>> 24 ? rgba : 0;
    }
  }
  return pixels;
}

export function upscaleCharacterFrame(image, frame) {
  const initial = framePixels(image, frame);
  const doubled = scale2x(initial, frame.width, frame.height);
  const final = scale2x(doubled, frame.width * 2, frame.height * 2);
  const rgba = Buffer.allocUnsafe(final.length * 4);
  final.forEach((pixel, index) => rgba.writeUInt32LE(pixel, index * 4));
  return shadeInterior(rgba, frame.width * RESOLUTION, frame.height * RESOLUTION);
}

function framesFor(asset) {
  const frames = [asset.frame ?? { x: 0, y: 0, ...asset.dimensions }];
  for (const state of Object.values(asset.animationFrames ?? {})) {
    for (const direction of Object.values(state)) frames.push(...direction);
  }
  // Sleeping, sitting on the ground, sitting on a chair, phone and book. All share the walk cycle's crop.
  if (asset.dimensions.width === 384 && asset.dimensions.height === 224) {
    for (const [y, count] of [[64, 6], [96, 12], [128, 12], [160, 12], [192, 12]])
      for (let i = 0; i < count; i++) frames.push({ x: i * 16, y, width: 16, height: 32 });
  }
  const unique = new Map(
    frames.map((frame) => [`${frame.x}:${frame.y}:${frame.width}:${frame.height}`, frame]),
  );
  return [...unique.values()];
}

function assertSafeFrame(frame, dimensions) {
  const { x, y, width, height } = frame;
  if (
    ![x, y, width, height].every(Number.isSafeInteger) ||
    x < 0 ||
    y < 0 ||
    width < 1 ||
    height < 1 ||
    x + width > dimensions.width ||
    y + height > dimensions.height
  ) {
    throw new Error('Character frame exceeds source image bounds.');
  }
}

function prepareAtlas(image, frames) {
  // Retain manifest coordinates and include every referenced animation frame.
  // The unused emote rows need not occupy decoded memory in the app.
  const width = Math.max(...frames.map((frame) => frame.x + frame.width)) * RESOLUTION;
  const height = Math.max(...frames.map((frame) => frame.y + frame.height)) * RESOLUTION;
  if (width * height * 4 > MAX_TEXTURE_BYTES)
    throw new Error('HD character atlas exceeds the texture decode limit.');
  const pixels = Buffer.alloc(width * height * 4);
  for (const frame of frames) {
    const scaled = upscaleCharacterFrame(image, frame);
    const frameWidth = frame.width * RESOLUTION;
    for (let y = 0; y < frame.height * RESOLUTION; y += 1) {
      const target = ((frame.y * RESOLUTION + y) * width + frame.x * RESOLUTION) * 4;
      scaled.copy(pixels, target, y * frameWidth * 4, (y + 1) * frameWidth * 4);
    }
  }
  return { width, height, pixels };
}

function safeDirectory(root, relative, create = false) {
  let directory = root;
  for (const segment of relative.split('/')) {
    directory = path.join(directory, segment);
    if (create && !fs.existsSync(directory)) fs.mkdirSync(directory);
    const stats = fs.lstatSync(directory);
    if (!stats.isDirectory() || stats.isSymbolicLink())
      throw new Error(`Unsafe character asset directory: ${directory}`);
  }
  return directory;
}

function preparedSource(root, relative) {
  const segments = relative.split('/');
  if (segments.some((segment) => !segment || segment === '.' || segment === '..' || /[:\\]/.test(segment))) {
    throw new Error('Unsafe premium character source path.');
  }
  const directory = safeDirectory(
    root,
    ['assets', 'generated', 'premium', ...segments.slice(0, -1)].join('/'),
  );
  const source = path.join(directory, segments.at(-1));
  const stats = fs.lstatSync(source);
  if (!stats.isFile() || stats.isSymbolicLink())
    throw new Error('Premium character source must be a regular file.');
  return fs.readFileSync(source);
}

function writeFile(target, bytes) {
  for (const filename of [target, `${target}.tmp`]) {
    const stats = fs.lstatSync(filename, { throwIfNoEntry: false });
    if (stats && (!stats.isFile() || stats.isSymbolicLink()))
      throw new Error('Character HD output must be a regular file.');
  }
  fs.writeFileSync(`${target}.tmp`, bytes);
  fs.renameSync(`${target}.tmp`, target);
}

function fileReady(file, width, height) {
  const stats = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!stats) return false;
  if (!stats.isFile() || stats.isSymbolicLink())
    throw new Error('Character HD output must be a regular file.');
  try {
    const image = decodePngRgba(fs.readFileSync(file));
    return image.width === width && image.height === height;
  } catch {
    return false;
  }
}

function prepareAsset(root, output, asset) {
  const source = preparedSource(root, asset.texturePath);
  const frames = framesFor(asset);
  frames.forEach((frame) => assertSafeFrame(frame, asset.dimensions));
  const thumbnailFrame = asset.animationFrames?.idle?.south?.[0] ?? frames[0];
  const width = Math.max(...frames.map((frame) => frame.x + frame.width)) * RESOLUTION;
  const height = Math.max(...frames.map((frame) => frame.y + frame.height)) * RESOLUTION;
  // A content-addressed local output can be reused after a repeated preparation.
  const name = createHash('sha256')
    .update(VERSION)
    .update(source)
    .update(JSON.stringify(frames))
    .update(JSON.stringify(thumbnailFrame))
    .digest('hex')
    .slice(0, 24);
  const atlasName = `${name}.png`;
  const thumbnailName = `${name}-thumb.png`;
  const atlasPath = path.join(output, atlasName);
  const thumbnailPath = path.join(output, thumbnailName);
  const thumbnailWidth = thumbnailFrame.width * RESOLUTION;
  const thumbnailHeight = thumbnailFrame.height * RESOLUTION;
  const atlasReady = fileReady(atlasPath, width, height);
  const thumbnailReady = fileReady(thumbnailPath, thumbnailWidth, thumbnailHeight);
  if (!atlasReady || !thumbnailReady) {
    const image = decodePngRgba(source);
    if (image.width !== asset.dimensions.width || image.height !== asset.dimensions.height) {
      throw new Error(`Character dimensions changed: ${asset.id}`);
    }
    if (!atlasReady) {
      const atlas = prepareAtlas(image, frames);
      writeFile(atlasPath, encodePngRgba(atlas.width, atlas.height, atlas.pixels));
    }
    if (!thumbnailReady) {
      writeFile(
        thumbnailPath,
        encodePngRgba(thumbnailWidth, thumbnailHeight, upscaleCharacterFrame(image, thumbnailFrame)),
      );
    }
  }
  return { atlasName, thumbnailName, width, height, thumbnailFrame };
}

export function preparePremiumCharacterHd(projectRoot) {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(projectRoot, 'assets', 'manifests', 'limezu.json'), 'utf8'),
  );
  const characterAssets = manifest.assets.filter((asset) => asset.category === 'character');
  const moduleDirectory = safeDirectory(projectRoot, 'src/assets', true);
  const entries = [];
  const usedFiles = new Set();
  const output = safeDirectory(projectRoot, OUTPUT, true);
  for (const asset of characterAssets) {
    const { atlasName, thumbnailName, width, height, thumbnailFrame } = prepareAsset(
      projectRoot,
      output,
      asset,
    );
    usedFiles.add(atlasName);
    usedFiles.add(thumbnailName);
    const atlas = `require(${JSON.stringify(`../../${OUTPUT}/${atlasName}`)})`;
    const thumbnail = `require(${JSON.stringify(`../../${OUTPUT}/${thumbnailName}`)})`;
    entries.push(
      `  ${JSON.stringify(asset.id)}: { source: ${atlas}, width: ${width}, height: ${height}, resolution: ${RESOLUTION}, thumbnail: ${thumbnail}, thumbnailFrame: ${JSON.stringify(thumbnailFrame)} },`,
    );
  }
  const registry = [
    '// Generated by scripts/assets/prepare-character-hd.mjs. Do not edit by hand.',
    'import type { AssetRectangle } from "./types";',
    'export interface PremiumCharacterHd {',
    '  readonly source: number; readonly width: number; readonly height: number; readonly resolution: number;',
    '  readonly thumbnail: number; readonly thumbnailFrame: AssetRectangle;',
    '}',
    'export const premiumCharacterHd: Readonly<Record<string, PremiumCharacterHd>> = Object.freeze({',
    ...entries,
    '});',
    '',
  ].join('\n');
  writeFile(path.join(moduleDirectory, path.basename(MODULE)), registry);
  // Remove obsolete generated PNGs only after the complete registry is in place.
  for (const file of fs.readdirSync(output, { withFileTypes: true })) {
    if (!usedFiles.has(file.name) && file.isFile() && /^[0-9a-f]{24}(?:-thumb)?\.png$/.test(file.name)) {
      fs.unlinkSync(path.join(output, file.name));
    }
  }
  return characterAssets.length;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  console.log(`Prepared HD artwork for ${preparePremiumCharacterHd(projectRoot)} character assets.`);
}
