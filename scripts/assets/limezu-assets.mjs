import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { cropPngRgba } from './pngRgbaCrop.mjs';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const defaultProjectRoot = path.resolve(scriptDirectory, '..', '..');
const validationModuleUrl = pathToFileURL(path.join(defaultProjectRoot, 'src', 'assets', 'validation', 'manifest.ts')).href;
const OUTPUT_DIRECTORY = 'assets/generated/premium';
const MANIFEST_PATH = 'assets/manifests/limezu.json';
const GENERATED_MODULE_PATH = 'src/assets/premiumAssetBundle.ts';
const SELECTION_PATH = 'scripts/assets/limezu-selection.json';
const REPORT_PATH = '.tmp/phase2/limezu-processing-report.json';
const MAX_DECODED_RGBA_BYTES = 16 * 1024 * 1024;
const MAX_PNG_SIDE = 8192;
const MAX_PNG_FILE_BYTES = 64 * 1024 * 1024;
const compareStrings = (left, right) => left < right ? -1 : left > right ? 1 : 0;
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let value = 0; value < table.length; value += 1) {
    let crc = value;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1);
    table[value] = crc >>> 0;
  }
  return table;
})();

const EMPTY_MANIFEST = {
  schemaVersion: 1,
  pack: { id: 'limezu', version: 'source-unverified' },
  license: { name: 'LimeZu Modern Exteriors and Modern Interiors license' },
  attribution: { creator: 'LimeZu', source: 'Modern Exteriors and Modern Interiors', url: 'https://limezu.itch.io/' },
  assets: [],
  fallbacks: { default: 'terrain.grass.default' },
};

function parseArguments(argv) {
  const [command, ...args] = argv;
  const options = {};
  for (const argument of args) {
    const separator = argument.indexOf('=');
    if (!argument.startsWith('--') || separator < 0) {
      throw new Error(`Unsupported argument ${JSON.stringify(argument)}; use --name=value.`);
    }
    const name = argument.slice(2, separator);
    const value = argument.slice(separator + 1);
    if (!['mode', 'project-root', 'asset-source-root'].includes(name) || !value) {
      throw new Error(`Unsupported or empty option ${JSON.stringify(argument)}.`);
    }
    options[name] = value;
  }
  return { command: command ?? '', options };
}

function isContained(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative === '' || (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith(`..${path.sep}`));
}

function normalizeRelativePath(value, label) {
  if (typeof value !== 'string' || value.length === 0 || value.includes('\0')) {
    throw new Error(`${label} must be a non-empty relative path.`);
  }
  const normalizedSeparators = value.replaceAll('\\', '/');
  if (normalizedSeparators.startsWith('/') || /^[A-Za-z]:/.test(normalizedSeparators)) {
    throw new Error(`${label} must be relative.`);
  }
  const segments = normalizedSeparators.split('/');
  if (segments.some((segment) => !segment || segment === '.' || segment === '..' || segment.includes(':'))) {
    throw new Error(`${label} must not contain empty, dot, or parent-directory segments.`);
  }
  return segments.join(path.sep);
}

function realDirectory(value, label) {
  const stats = fs.lstatSync(value);
  if (!stats.isDirectory() || stats.isSymbolicLink()) {
    throw new Error(`${label} must be a real directory, not a link.`);
  }
  return fs.realpathSync(value);
}

function resolveExistingFile(root, relativePath, label) {
  const normalized = normalizeRelativePath(relativePath, label);
  const rootReal = realDirectory(root, `${label} root`);
  const segments = normalized.split(path.sep);
  let current = rootReal;
  for (const [index, segment] of segments.entries()) {
    current = path.join(current, segment);
    let stats;
    try {
      stats = fs.lstatSync(current);
    } catch (error) {
      if (error.code === 'ENOENT') throw new Error(`${label} does not exist: ${relativePath}`);
      throw error;
    }
    if (stats.isSymbolicLink()) throw new Error(`${label} must not traverse symbolic links.`);
    if (index < segments.length - 1 && !stats.isDirectory()) {
      throw new Error(`${label} contains a non-directory path segment.`);
    }
    if (index === segments.length - 1 && !stats.isFile()) {
      throw new Error(`${label} must identify a regular file.`);
    }
  }
  const candidate = fs.realpathSync(current);
  if (!isContained(rootReal, candidate)) throw new Error(`${label} resolves outside its root.`);
  return candidate;
}

function resolveDirectoryUnderRoot(root, relativePath, label, create = false) {
  const normalized = normalizeRelativePath(relativePath, label);
  const rootReal = fs.realpathSync(root);
  let current = rootReal;
  for (const segment of normalized.split(path.sep)) {
    current = path.join(current, segment);
    if (create && !fs.existsSync(current)) fs.mkdirSync(current);
    if (!fs.existsSync(current)) throw new Error(`${label} does not exist.`);
    const stats = fs.lstatSync(current);
    if (stats.isSymbolicLink() || !stats.isDirectory()) {
      throw new Error(`${label} must contain only real directories, not links or files.`);
    }
  }
  const candidate = fs.realpathSync(current);
  if (!isContained(rootReal, candidate)) throw new Error(`${label} resolves outside its root.`);
  return candidate;
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function resolveOutputFile(root, relativePath, label, createParents = false) {
  const normalized = normalizeRelativePath(relativePath, label);
  const rootReal = fs.realpathSync(root);
  const segments = normalized.split(path.sep);
  let current = rootReal;
  for (const [index, segment] of segments.entries()) {
    current = path.join(current, segment);
    if (createParents && index < segments.length - 1 && !fs.existsSync(current)) {
      fs.mkdirSync(current);
    }
    if (!fs.existsSync(current)) continue;
    const stats = fs.lstatSync(current);
    if (stats.isSymbolicLink()) throw new Error(`${label} must not traverse symbolic links.`);
    if (index < segments.length - 1 && !stats.isDirectory()) {
      throw new Error(`${label} contains a non-directory path segment.`);
    }
    if (index === segments.length - 1 && !stats.isFile()) {
      throw new Error(`${label} already exists and is not a regular file.`);
    }
  }
  if (!isContained(rootReal, current)) throw new Error(`${label} resolves outside its root.`);
  return current;
}

function readPngChunks(buffer, label) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (buffer.length < 45 || !buffer.subarray(0, 8).equals(signature)) {
    throw new Error(`File is not a complete PNG: ${label}`);
  }
  if (buffer.readUInt32BE(8) !== 13 || buffer.toString('ascii', 12, 16) !== 'IHDR') {
    throw new Error(`PNG has no canonical IHDR header: ${label}`);
  }
  const chunks = [];
  let sawEnd = false;
  let sawImageData = false;
  let endedImageData = false;
  let sawPalette = false;
  let sawTransparency = false;
  let imageDataBytes = 0;
  for (let offset = 8; offset + 12 <= buffer.length;) {
    const length = buffer.readUInt32BE(offset);
    const chunkType = buffer.toString('ascii', offset + 4, offset + 8);
    const next = offset + 12 + length;
    if (next > buffer.length) throw new Error(`PNG contains a truncated ${chunkType} chunk: ${label}`);
    if (!/^[A-Za-z]{4}$/.test(chunkType)) throw new Error(`PNG contains an invalid chunk type: ${label}`);
    if (chunks.length === 0 && chunkType !== 'IHDR') throw new Error(`PNG must begin with IHDR: ${label}`);
    if (chunks.length > 0 && chunkType === 'IHDR') throw new Error(`PNG contains more than one IHDR chunk: ${label}`);
    if (endedImageData && chunkType === 'IDAT') throw new Error(`PNG IDAT chunks must be consecutive: ${label}`);
    if (chunkType === 'IDAT') sawImageData = true;
    else if (sawImageData) endedImageData = true;
    if (chunkType === 'PLTE') {
      if (sawPalette || sawImageData || length < 3 || length > 768 || length % 3 !== 0) {
        throw new Error(`PNG PLTE chunk is invalid or out of order: ${label}`);
      }
      sawPalette = true;
    }
    if (chunkType === 'tRNS') {
      if (sawTransparency || sawImageData) throw new Error(`PNG tRNS chunk is invalid or out of order: ${label}`);
      sawTransparency = true;
    }
    if (['acTL', 'fcTL', 'fdAT'].includes(chunkType)) throw new Error(`Animated PNG input is unsupported: ${label}`);
    if (chunkType === 'IDAT') imageDataBytes += length;
    const critical = chunkType.charCodeAt(0) >= 65 && chunkType.charCodeAt(0) <= 90;
    if (critical && !['IHDR', 'PLTE', 'IDAT', 'IEND'].includes(chunkType)) {
      throw new Error(`PNG contains unsupported critical chunk ${chunkType}: ${label}`);
    }
    const recordedCrc = buffer.readUInt32BE(offset + 8 + length);
    if (crc32(buffer.subarray(offset + 4, offset + 8 + length)) !== recordedCrc) {
      throw new Error(`PNG contains an invalid ${chunkType} CRC: ${label}`);
    }
    chunks.push({ type: chunkType, data: buffer.subarray(offset + 8, offset + 8 + length) });
    if (chunkType === 'IEND') {
      if (length !== 0 || next !== buffer.length) throw new Error(`PNG IEND must be empty and terminal: ${label}`);
      sawEnd = true;
      break;
    }
    offset = next;
  }
  if (!sawEnd || !sawImageData || imageDataBytes === 0) {
    throw new Error(`PNG is missing image data or a terminal IEND: ${label}`);
  }
  return chunks;
}

function readPngMetadata(filePath, providedBuffer) {
  if (!providedBuffer && fs.statSync(filePath).size > MAX_PNG_FILE_BYTES) {
    throw new Error(`PNG exceeds the 64 MiB source file budget: ${filePath}`);
  }
  const buffer = providedBuffer ?? fs.readFileSync(filePath);
  if (buffer.length > MAX_PNG_FILE_BYTES) throw new Error(`PNG exceeds the 64 MiB source file budget: ${filePath}`);
  const chunks = readPngChunks(buffer, filePath);
  const ihdr = chunks[0].data;
  if (ihdr.length !== 13) throw new Error(`PNG IHDR chunk must contain 13 bytes: ${filePath}`);
  const width = ihdr.readUInt32BE(0);
  const height = ihdr.readUInt32BE(4);
  const bitDepth = ihdr.readUInt8(8);
  const colorType = ihdr.readUInt8(9);
  const compressionMethod = ihdr.readUInt8(10);
  const filterMethod = ihdr.readUInt8(11);
  const interlaceMethod = ihdr.readUInt8(12);
  if (width <= 0 || height <= 0 || width > MAX_PNG_SIDE || height > MAX_PNG_SIDE) {
    throw new Error(`PNG dimensions must be between 1 and ${MAX_PNG_SIDE} pixels per side: ${filePath}`);
  }
  if (width * height * 4 > MAX_DECODED_RGBA_BYTES) {
    throw new Error(`PNG exceeds the 16 MiB decoded texture budget: ${filePath}`);
  }
  const validBitDepths = {
    0: [1, 2, 4, 8, 16],
    2: [8, 16],
    3: [1, 2, 4, 8],
    4: [8, 16],
    6: [8, 16],
  };
  if (!validBitDepths[colorType]?.includes(bitDepth)) {
    throw new Error(`PNG has an unsupported color type or bit depth: ${filePath}`);
  }
  if (compressionMethod !== 0 || filterMethod !== 0 || ![0, 1].includes(interlaceMethod)) {
    throw new Error(`PNG uses unsupported compression, filter, or interlace metadata: ${filePath}`);
  }
  const palette = chunks.find((chunk) => chunk.type === 'PLTE');
  const transparency = chunks.find((chunk) => chunk.type === 'tRNS');
  if ((colorType === 3 && !palette)
    || (palette && (colorType === 0 || colorType === 4))
    || (transparency && (colorType === 4 || colorType === 6))
    || (transparency && colorType === 0 && transparency.data.length !== 2)
    || (transparency && colorType === 2 && transparency.data.length !== 6)
    || (transparency && colorType === 3 && (!palette || transparency.data.length === 0 || transparency.data.length > palette.data.length / 3))) {
    throw new Error(`PNG palette or transparency metadata is invalid: ${filePath}`);
  }

  return {
    width,
    height,
    bitDepth,
    colorType,
    interlaceMethod,
    hasAlpha: colorType === 4 || colorType === 6 || chunks.some((chunk) => chunk.type === 'tRNS'),
    bytes: buffer.length,
    sha256: crypto.createHash('sha256').update(buffer).digest('hex'),
  };
}

function readPngFile(filePath) {
  if (fs.statSync(filePath).size > MAX_PNG_FILE_BYTES) {
    throw new Error(`PNG exceeds the 64 MiB source file budget: ${filePath}`);
  }
  return fs.readFileSync(filePath);
}

function processPng(sourceBytes, sourceMetadata, entry) {
  if (!entry.sourceRect) return { bytes: sourceBytes, outputMetadata: sourceMetadata };
  if (entry.dimensions.width !== entry.sourceRect.width || entry.dimensions.height !== entry.sourceRect.height) {
    throw new Error(`${entry.id}.dimensions must equal sourceRect dimensions when cropping.`);
  }
  assertRectangle(entry.sourceRect, sourceMetadata, `${entry.id}.sourceRect`);
  const outputBytes = cropPngRgba(sourceBytes, entry.sourceRect);
  const outputMetadata = readPngMetadata(`${entry.id} generated crop`, outputBytes);
  if (outputMetadata.width !== entry.dimensions.width || outputMetadata.height !== entry.dimensions.height
    || outputMetadata.hasAlpha !== sourceMetadata.hasAlpha) {
    throw new Error(`${entry.id} crop changed dimensions or alpha metadata.`);
  }
  return { bytes: outputBytes, outputMetadata };
}

function assertRectangle(rectangle, dimensions, label) {
  if (rectangle === undefined) return;
  if (!rectangle || !Number.isInteger(rectangle.x) || !Number.isInteger(rectangle.y)
    || !Number.isInteger(rectangle.width) || !Number.isInteger(rectangle.height)
    || rectangle.x < 0 || rectangle.y < 0 || rectangle.width <= 0 || rectangle.height <= 0
    || rectangle.x + rectangle.width > dimensions.width || rectangle.y + rectangle.height > dimensions.height) {
    throw new Error(`${label} must be an integer rectangle inside the selected texture.`);
  }
}

function assertPoint(point, rectangle, label) {
  if (point === undefined) return;
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)
    || point.x < 0 || point.y < 0 || point.x > rectangle.width || point.y > rectangle.height) {
    throw new Error(`${label} must be within the selected frame.`);
  }
}

function loadSelection(projectRoot) {
  const selectionFile = resolveExistingFile(projectRoot, SELECTION_PATH, 'selection file');
  let selection;
  try {
    selection = JSON.parse(fs.readFileSync(selectionFile, 'utf8'));
  } catch (error) {
    throw new Error(`Could not parse ${SELECTION_PATH}: ${error.message}`);
  }
  if (!selection || selection.schemaVersion !== 1 || !selection.pack || selection.pack.id !== 'limezu') {
    throw new Error(`${SELECTION_PATH} must use schemaVersion 1 and pack.id "limezu".`);
  }
  if (typeof selection.sourceDirectory !== 'string' || !selection.sourceRoots
    || typeof selection.sourceRoots !== 'object' || Array.isArray(selection.sourceRoots)) {
    throw new Error(`${SELECTION_PATH} must define sourceDirectory and sourceRoots.`);
  }
  if (!Array.isArray(selection.assets)) throw new Error(`${SELECTION_PATH}.assets must be an array.`);
  if (!selection.fallbacks || typeof selection.fallbacks.default !== 'string') {
    throw new Error(`${SELECTION_PATH}.fallbacks.default is required.`);
  }
  return selection;
}

function buildManifest(selection, processedAssets) {
  const allowedDefinitionFields = [
    'anchor', 'pivot', 'frame', 'collisionBounds', 'supportedPalettes', 'paletteVariants',
    'layerOrder', 'layerOffset', 'bodyType', 'compatibleBodyTypes', 'animationFrames',
  ];
  const assets = processedAssets.map(({ entry, texturePath }) => {
    const { id, category, dimensions } = entry;
    const definition = { id, category: category ?? id.split('.')[0], texturePath, dimensions: { ...dimensions } };
    for (const field of allowedDefinitionFields) {
      if (entry[field] !== undefined) definition[field] = entry[field];
    }
    assertRectangle(definition.frame, dimensions, `${id}.frame`);
    const selectedFrame = definition.frame ?? { x: 0, y: 0, width: dimensions.width, height: dimensions.height };
    assertPoint(definition.anchor, selectedFrame, `${id}.anchor`);
    assertPoint(definition.pivot, selectedFrame, `${id}.pivot`);
    return definition;
  }).sort((left, right) => compareStrings(left.id, right.id));

  const ids = new Set();
  for (const asset of assets) {
    if (ids.has(asset.id)) throw new Error(`Duplicate semantic asset ID ${asset.id}.`);
    ids.add(asset.id);
  }
  if (assets.length === 0) throw new Error('Premium preparation requires at least one selected asset.');
  if (!ids.has(selection.fallbacks.default)) {
    throw new Error(`Default fallback ${selection.fallbacks.default} is not selected.`);
  }
  for (const [category, assetId] of Object.entries(selection.fallbacks)) {
    if (!ids.has(assetId)) throw new Error(`Fallback ${category} references unselected asset ${assetId}.`);
  }

  const manifest = {
    schemaVersion: 1,
    pack: { id: 'limezu', version: selection.pack.version ?? 'source-unverified' },
    license: selection.license ?? { name: 'LimeZu Modern Exteriors and Modern Interiors license' },
    attribution: selection.attribution ?? {
      creator: 'LimeZu',
      source: 'Modern Exteriors and Modern Interiors',
      url: 'https://limezu.itch.io/',
    },
    assets,
    fallbacks: Object.fromEntries(Object.entries(selection.fallbacks).sort(([left], [right]) => compareStrings(left, right))),
  };
  if (Array.isArray(selection.layers)) manifest.layers = selection.layers;
  if (Array.isArray(selection.animations)) manifest.animations = selection.animations;
  if (Array.isArray(selection.characterCombinations)) manifest.characterCombinations = selection.characterCombinations;
  return manifest;
}

function parsePngAssetEntry(entry, selection) {
  if (!entry || typeof entry.id !== 'string' || !/^[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9-]*){2,}$/.test(entry.id)) {
    throw new Error('Each asset needs a stable semantic ID with at least three dot-separated parts.');
  }
  if (typeof entry.sourcePack !== 'string' || !Object.hasOwn(selection.sourceRoots, entry.sourcePack)) {
    throw new Error(`${entry.id}.sourcePack must refer to a configured sourceRoots alias.`);
  }
  if (!entry.dimensions || !Number.isInteger(entry.dimensions.width) || !Number.isInteger(entry.dimensions.height)
    || entry.dimensions.width <= 0 || entry.dimensions.height <= 0) {
    throw new Error(`${entry.id}.dimensions must record positive source width and height.`);
  }
  const sourcePath = normalizeRelativePath(entry.sourcePath, `${entry.id}.sourcePath`);
  if (!sourcePath.toLowerCase().endsWith('.png')) throw new Error(`${entry.id}.sourcePath must identify a PNG file.`);
  const outputAlias = normalizeRelativePath(entry.outputAlias, `${entry.id}.outputAlias`);
  if (!/^[a-z0-9][a-z0-9._/-]*\.png$/.test(outputAlias.replaceAll('\\', '/'))) {
    throw new Error(`${entry.id}.outputAlias must be a lowercase, path-relative PNG alias.`);
  }
  if (Object.hasOwn(entry, 'sourceRect') && (!entry.sourceRect || typeof entry.sourceRect !== 'object')) {
    throw new Error(`${entry.id}.sourceRect must be an integer rectangle when provided.`);
  }
  if (entry.hasAlpha !== undefined && typeof entry.hasAlpha !== 'boolean') {
    throw new Error(`${entry.id}.hasAlpha must be a boolean when provided.`);
  }
  return { ...entry, sourcePath, outputAlias };
}

function sourceRootFor(projectRoot, selection, options, sourcePack) {
  const sourceDirectory = options['asset-source-root'] ?? selection.sourceDirectory;
  const sourceDirectoryRelative = normalizeRelativePath(sourceDirectory, 'asset source directory');
  const sourceDirectoryRoot = resolveDirectoryUnderRoot(projectRoot, sourceDirectoryRelative, 'asset source directory');
  const packRelative = normalizeRelativePath(selection.sourceRoots[sourcePack], `source root ${sourcePack}`);
  return resolveDirectoryUnderRoot(sourceDirectoryRoot, packRelative, `source root ${sourcePack}`);
}

function ensureDirectoryNoLinks(projectRoot, relativePath) {
  return resolveDirectoryUnderRoot(projectRoot, relativePath, 'output directory', true);
}

function writeFileAtomically(projectRoot, relativePath, content) {
  const target = resolveOutputFile(projectRoot, relativePath, relativePath, true);
  const temporary = `${target}.phase2-tmp`;
  if (fs.existsSync(temporary)) {
    const stats = fs.lstatSync(temporary);
    if (stats.isSymbolicLink() || !stats.isFile()) {
      throw new Error(`${relativePath} temporary output must be a regular file.`);
    }
  }
  fs.writeFileSync(temporary, content);
  fs.renameSync(temporary, target);
}

function emptyRuntimeModule() {
  return [
    '// Generated by scripts/assets/limezu-assets.mjs. Do not edit by hand.',
    'export const premiumAssetPackReady = false;',
    'export const premiumTextureSources: Readonly<Record<string, number>> = Object.freeze({});',
    '',
  ].join('\n');
}

function clearGeneratedDirectory(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const candidate = path.join(directory, entry.name);
    const stats = fs.lstatSync(candidate);
    if (stats.isSymbolicLink()) throw new Error(`Generated output cannot contain a symbolic link: ${candidate}`);
    if (stats.isDirectory()) {
      clearGeneratedDirectory(candidate);
      fs.rmdirSync(candidate);
    } else if (stats.isFile()) {
      fs.unlinkSync(candidate);
    } else {
      throw new Error(`Generated output contains an unsupported filesystem entry: ${candidate}`);
    }
  }
}

function writeEmptyRuntimeState(projectRoot, clearGenerated = true) {
  const generatedRoot = ensureDirectoryNoLinks(projectRoot, OUTPUT_DIRECTORY);
  if (clearGenerated) clearGeneratedDirectory(generatedRoot);
  writeFileAtomically(projectRoot, MANIFEST_PATH, `${JSON.stringify(EMPTY_MANIFEST, null, 2)}\n`);
  writeFileAtomically(projectRoot, GENERATED_MODULE_PATH, emptyRuntimeModule());
  writeFileAtomically(projectRoot, REPORT_PATH, `${JSON.stringify({ schemaVersion: 1, packId: 'limezu', ready: false, assets: [] }, null, 2)}\n`);
}

function generatedRuntimeModule(processedAssets) {
  const requiredSources = new Map();
  for (const { entry, texturePath } of processedAssets) {
    const staticPath = `../../assets/generated/premium/${texturePath}`;
    requiredSources.set(entry.id, staticPath);
  }
  const entries = [...requiredSources.entries()].sort(([left], [right]) => compareStrings(left, right));
  return [
    '// Generated by scripts/assets/limezu-assets.mjs. Do not edit by hand.',
    'export const premiumAssetPackReady = true;',
    'export const premiumTextureSources: Readonly<Record<string, number>> = Object.freeze({',
    ...entries.map(([assetId, staticPath]) => `  ${JSON.stringify(assetId)}: require(${JSON.stringify(staticPath)}),`),
    '});',
    '',
  ].join('\n');
}

async function validateManifest(manifest) {
  const { validateAssetManifest } = await import(validationModuleUrl);
  return validateAssetManifest(manifest);
}

function ensureProjectRoot(projectRoot) {
  return realDirectory(projectRoot, 'project root');
}

function prepareOutputAssets(projectRoot, selection, options) {
  const preparedByAlias = new Map();
  const preparedByHash = new Map();
  const writesByAlias = new Map();
  const report = [];
  const entries = selection.assets.map((entry) => parsePngAssetEntry(entry, selection))
    .sort((left, right) => compareStrings(left.id, right.id));

  for (const entry of entries) {
    const packRoot = sourceRootFor(projectRoot, selection, options, entry.sourcePack);
    const sourceFile = resolveExistingFile(packRoot, entry.sourcePath, `${entry.id}.sourcePath`);
    const sourceBytes = readPngFile(sourceFile);
    const sourceMetadata = readPngMetadata(sourceFile, sourceBytes);
    const processed = processPng(sourceBytes, sourceMetadata, entry);
    const outputMetadata = processed.outputMetadata;
    if (!entry.sourceRect && (sourceMetadata.width !== entry.dimensions.width || sourceMetadata.height !== entry.dimensions.height)) {
      throw new Error(`${entry.id} source dimensions are ${sourceMetadata.width}x${sourceMetadata.height}, selection records ${entry.dimensions.width}x${entry.dimensions.height}.`);
    }
    if (entry.hasAlpha !== undefined && entry.hasAlpha !== sourceMetadata.hasAlpha) {
      throw new Error(`${entry.id} alpha metadata does not match its PNG source.`);
    }
    const defaultFrame = entry.frame ?? { x: 0, y: 0, width: outputMetadata.width, height: outputMetadata.height };
    assertRectangle(defaultFrame, outputMetadata, `${entry.id}.frame`);

    const existingAliasHash = preparedByAlias.get(entry.outputAlias);
    if (existingAliasHash && existingAliasHash !== outputMetadata.sha256) {
      throw new Error(`Output alias ${entry.outputAlias} maps to more than one source image.`);
    }
    const normalizedAlias = entry.outputAlias.replaceAll('\\', '/').toLowerCase();
    for (const knownAlias of preparedByAlias.keys()) {
      const normalizedKnownAlias = knownAlias.replaceAll('\\', '/').toLowerCase();
      if (normalizedAlias !== normalizedKnownAlias
        && (normalizedAlias.startsWith(`${normalizedKnownAlias}/`) || normalizedKnownAlias.startsWith(`${normalizedAlias}/`))) {
        throw new Error(`Output aliases ${entry.outputAlias} and ${knownAlias} conflict as file and directory paths.`);
      }
      if (normalizedAlias === normalizedKnownAlias && knownAlias !== entry.outputAlias) {
        throw new Error(`Output aliases ${entry.outputAlias} and ${knownAlias} collide on case-insensitive filesystems.`);
      }
    }
    const existingHashAlias = preparedByHash.get(outputMetadata.sha256);
    if (existingHashAlias && existingHashAlias !== entry.outputAlias) {
      throw new Error(`Identical source PNGs must share one outputAlias (${existingHashAlias}); ${entry.outputAlias} would duplicate bytes.`);
    }

    preparedByAlias.set(entry.outputAlias, outputMetadata.sha256);
    preparedByHash.set(outputMetadata.sha256, entry.outputAlias);
    writesByAlias.set(entry.outputAlias, { bytes: processed.bytes, metadata: outputMetadata });
    report.push({
      id: entry.id,
      sourcePack: entry.sourcePack,
      sourcePath: entry.sourcePath.replaceAll('\\', '/'),
      sourceBytes: sourceMetadata.bytes,
      sourceSha256: sourceMetadata.sha256,
      sourceDimensions: { width: sourceMetadata.width, height: sourceMetadata.height },
      sourceHasAlpha: sourceMetadata.hasAlpha,
      sourceRect: entry.sourceRect,
      outputBytes: outputMetadata.bytes,
      outputSha256: outputMetadata.sha256,
      outputAlias: entry.outputAlias.replaceAll('\\', '/'),
      dimensions: { width: outputMetadata.width, height: outputMetadata.height },
      hasAlpha: outputMetadata.hasAlpha,
      frame: entry.frame,
    });
  }

  const processedAssets = entries.map((entry) => ({ entry, texturePath: entry.outputAlias.replaceAll('\\', '/') }));
  const manifest = buildManifest(selection, processedAssets);
  return { writes: [...writesByAlias.entries()], processedAssets, manifest, report };
}

function commitPreparedAssets(projectRoot, writes) {
  const generatedRoot = ensureDirectoryNoLinks(projectRoot, OUTPUT_DIRECTORY);
  clearGeneratedDirectory(generatedRoot);
  for (const [outputAlias, { bytes, metadata }] of writes) {
    writeFileAtomically(generatedRoot, outputAlias, bytes);
    const outputPath = resolveExistingFile(generatedRoot, outputAlias, `${outputAlias} generated output`);
    const outputMetadata = readPngMetadata(outputPath);
    if (outputMetadata.sha256 !== metadata.sha256 || outputMetadata.width !== metadata.width
      || outputMetadata.height !== metadata.height || outputMetadata.hasAlpha !== metadata.hasAlpha) {
      throw new Error(`Generated PNG verification failed for ${outputAlias}.`);
    }
  }
}

async function preparePremium(projectRoot, options, mode) {
  const selection = loadSelection(projectRoot);
  const sourceDirectory = options['asset-source-root'] ?? selection.sourceDirectory;
  const hasSources = fs.existsSync(path.join(projectRoot, sourceDirectory));
  if (mode === 'auto') {
    try {
      const existing = await validatePreparedPack(projectRoot, options);
      if (existing.ready || !hasSources) {
        return existing.ready
          ? { ready: true, message: `Premium pack is already prepared (${existing.assetCount} definitions).` }
          : { ready: false, message: 'Premium pack is unavailable; placeholder providers remain active.' };
      }
    } catch {
      // Rebuild from private sources when the existing generated state is incomplete or stale.
    }
  }

  const shouldPreparePremium = mode === 'premium' || (mode === 'auto' && selection.assets.length > 0 && hasSources);
  if (!shouldPreparePremium) {
    writeEmptyRuntimeState(projectRoot, mode === 'placeholder');
    return { ready: false, message: 'Premium pack unavailable; placeholder providers remain active.' };
  }
  if (mode !== 'premium' && mode !== 'auto') throw new Error(`Unsupported prepare mode ${JSON.stringify(mode)}.`);
  if (selection.assets.length === 0) {
    throw new Error('Premium mode requires a non-empty curated asset selection.');
  }

  const { writes, processedAssets, manifest, report } = prepareOutputAssets(projectRoot, selection, options);
  const issues = await validateManifest(manifest);
  if (issues.length) {
    throw new Error(`Generated premium manifest is invalid: ${issues.map(({ path: issuePath, message }) => `${issuePath}: ${message}`).join('; ')}`);
  }
  commitPreparedAssets(projectRoot, writes);

  const reportContent = {
    schemaVersion: 1,
    packId: 'limezu',
    version: manifest.pack.version,
    ready: true,
    assets: report,
  };
  writeFileAtomically(projectRoot, REPORT_PATH, `${JSON.stringify(reportContent, null, 2)}\n`);
  writeFileAtomically(projectRoot, MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
  writeFileAtomically(projectRoot, GENERATED_MODULE_PATH, generatedRuntimeModule(processedAssets));
  return { ready: true, message: `Prepared ${report.length} premium asset definition(s).` };
}

async function validatePreparedPack(projectRoot, options) {
  const manifestFile = resolveExistingFile(projectRoot, MANIFEST_PATH, 'premium manifest');
  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  const moduleSource = fs.readFileSync(resolveExistingFile(projectRoot, GENERATED_MODULE_PATH, 'generated asset module'), 'utf8');
  if (!Array.isArray(manifest.assets)) throw new Error('Premium manifest must declare an assets array.');
  const ready = moduleSource.includes('export const premiumAssetPackReady = true;');
  if (!ready) {
    if (manifest.assets.length > 0 || moduleSource !== emptyRuntimeModule()) {
      throw new Error('Disabled premium state must have an empty manifest and generated source table.');
    }
    const outputRoot = resolveDirectoryUnderRoot(projectRoot, OUTPUT_DIRECTORY, 'generated premium output');
    listGeneratedFiles(outputRoot);
    const disabledReport = JSON.parse(fs.readFileSync(resolveExistingFile(projectRoot, REPORT_PATH, 'processing report'), 'utf8'));
    if (disabledReport.schemaVersion !== 1 || disabledReport.packId !== 'limezu'
      || disabledReport.ready !== false || !Array.isArray(disabledReport.assets) || disabledReport.assets.length > 0) {
      throw new Error('Disabled premium state must have an empty processing report.');
    }
    return { ready: false, assetCount: 0 };
  }
  if (!Array.isArray(manifest.assets) || manifest.assets.length === 0) throw new Error('Premium source table is enabled without manifest assets.');
  const manifestIssues = await validateManifest(manifest);
  if (manifestIssues.length) {
    throw new Error(`Premium manifest is invalid: ${manifestIssues.map(({ path: issuePath, message }) => `${issuePath}: ${message}`).join('; ')}`);
  }

  const selection = loadSelection(projectRoot);
  const processedAssets = selection.assets.map((entry) => parsePngAssetEntry(entry, selection))
    .sort((left, right) => compareStrings(left.id, right.id))
    .map((entry) => ({ entry, texturePath: entry.outputAlias.replaceAll('\\', '/') }));
  const expectedManifest = buildManifest(selection, processedAssets);
  if (JSON.stringify(manifest) !== JSON.stringify(expectedManifest)) {
    throw new Error('Premium manifest does not match the curated selection file.');
  }
  if (moduleSource !== generatedRuntimeModule(processedAssets)) {
    throw new Error('Generated runtime source table does not match the premium manifest.');
  }

  const reportFile = resolveExistingFile(projectRoot, REPORT_PATH, 'processing report');
  const report = JSON.parse(fs.readFileSync(reportFile, 'utf8'));
  if (report.schemaVersion !== 1 || report.packId !== 'limezu' || report.version !== manifest.pack.version
    || report.ready !== true || !Array.isArray(report.assets)) {
    throw new Error('Premium processing report is missing or invalid.');
  }
  const reportById = new Map(report.assets.map((entry) => [entry.id, entry]));
  if (reportById.size !== manifest.assets.length) throw new Error('Premium processing report asset count does not match the manifest.');

  const outputRoot = resolveDirectoryUnderRoot(projectRoot, OUTPUT_DIRECTORY, 'generated premium output');
  const selectedAliases = new Set();
  const sourceIds = new Set();
  for (const asset of manifest.assets) {
    if (sourceIds.has(asset.id)) throw new Error(`Duplicate semantic asset ID ${asset.id}.`);
    sourceIds.add(asset.id);
    const relativeOutput = normalizeRelativePath(asset.texturePath, `${asset.id}.texturePath`);
    selectedAliases.add(relativeOutput.replaceAll('\\', '/').toLowerCase());
    const outputFile = resolveExistingFile(outputRoot, relativeOutput, `${asset.id}.texturePath`);
    const metadata = readPngMetadata(outputFile);
    if (metadata.width !== asset.dimensions.width || metadata.height !== asset.dimensions.height) {
      throw new Error(`${asset.id} generated texture dimensions do not match the manifest.`);
    }
    const selectionEntry = selection.assets.find((entry) => entry.id === asset.id);
    if (!selectionEntry) throw new Error(`${asset.id} is missing from the curated selection.`);
    const parsedEntry = parsePngAssetEntry(selectionEntry, selection);
    const sourceRoot = sourceRootFor(projectRoot, selection, options, parsedEntry.sourcePack);
    const sourceFile = resolveExistingFile(sourceRoot, parsedEntry.sourcePath, `${asset.id}.sourcePath`);
    const sourceBytes = readPngFile(sourceFile);
    const sourceMetadata = readPngMetadata(sourceFile, sourceBytes);
    const processed = processPng(sourceBytes, sourceMetadata, parsedEntry);
    const reportEntry = reportById.get(asset.id);
    if (!reportEntry) throw new Error(`Processing report is missing ${asset.id}.`);
    const expectedAlias = parsedEntry.outputAlias.replaceAll('\\', '/');
    if (reportEntry.outputAlias !== expectedAlias || reportEntry.sourcePack !== parsedEntry.sourcePack
      || reportEntry.sourcePath !== parsedEntry.sourcePath.replaceAll('\\', '/')
      || reportEntry.sourceBytes !== sourceMetadata.bytes || reportEntry.sourceSha256 !== sourceMetadata.sha256
      || reportEntry.sourceHasAlpha !== sourceMetadata.hasAlpha
      || JSON.stringify(reportEntry.sourceDimensions) !== JSON.stringify({ width: sourceMetadata.width, height: sourceMetadata.height })
      || JSON.stringify(reportEntry.sourceRect) !== JSON.stringify(parsedEntry.sourceRect)
      || reportEntry.outputSha256 !== metadata.sha256 || metadata.sha256 !== processed.outputMetadata.sha256
      || !fs.readFileSync(outputFile).equals(processed.bytes)
      || reportEntry.dimensions?.width !== metadata.width || reportEntry.dimensions?.height !== metadata.height
      || reportEntry.hasAlpha !== metadata.hasAlpha || reportEntry.outputBytes !== metadata.bytes
      || metadata.hasAlpha !== sourceMetadata.hasAlpha) {
      throw new Error(`${asset.id} source, output, and processing report hashes or metadata do not agree.`);
    }
  }
  const generatedAliases = listGeneratedFiles(outputRoot).map((alias) => alias.toLowerCase());
  if (generatedAliases.length !== selectedAliases.size || generatedAliases.some((alias) => !selectedAliases.has(alias))) {
    throw new Error('Generated premium output contains missing or unselected files.');
  }
  return { ready: true, assetCount: manifest.assets.length };
}

function listGeneratedFiles(root) {
  const files = [];
  const walk = (directory, relativeDirectory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true }).sort((left, right) => compareStrings(left.name, right.name))) {
      const candidate = path.join(directory, entry.name);
      const stats = fs.lstatSync(candidate);
      if (stats.isSymbolicLink()) throw new Error(`Generated output cannot contain a symbolic link: ${candidate}`);
      const relativePath = path.join(relativeDirectory, entry.name);
      if (stats.isDirectory()) {
        walk(candidate, relativePath);
      } else if (stats.isFile()) {
        if (!entry.name.toLowerCase().endsWith('.png')) throw new Error(`Generated output contains a non-PNG file: ${candidate}`);
        files.push(relativePath.replaceAll('\\', '/'));
      } else {
        throw new Error(`Generated output contains an unsupported filesystem entry: ${candidate}`);
      }
    }
  };
  walk(root, '');
  return files;
}

function discoverSources(projectRoot, options) {
  const selection = loadSelection(projectRoot);
  const sourceDirectory = options['asset-source-root'] ?? selection.sourceDirectory;
  const sourceDirectoryRoot = resolveDirectoryUnderRoot(projectRoot, sourceDirectory, 'asset source directory');
  const counts = { files: 0, bytes: 0, extensions: {} };
  const sourceRoots = Object.entries(selection.sourceRoots).sort(([left], [right]) => compareStrings(left, right));
  for (const [alias, relativePackRoot] of sourceRoots) {
    const packRoot = resolveDirectoryUnderRoot(sourceDirectoryRoot, relativePackRoot, `source root ${alias}`);
    const walk = (directory) => {
      for (const entry of fs.readdirSync(directory, { withFileTypes: true }).sort((left, right) => compareStrings(left.name, right.name))) {
        if (entry.isSymbolicLink()) throw new Error(`Source pack contains a symbolic link: ${path.relative(sourceDirectoryRoot, path.join(directory, entry.name))}`);
        const candidate = path.join(directory, entry.name);
        if (entry.isDirectory()) {
          walk(candidate);
        } else if (entry.isFile()) {
          const extension = path.extname(entry.name).toLowerCase() || '[none]';
          const bytes = fs.statSync(candidate).size;
          counts.files += 1;
          counts.bytes += bytes;
          counts.extensions[extension] = (counts.extensions[extension] ?? 0) + 1;
        }
      }
    };
    walk(packRoot);
  }
  const report = { schemaVersion: 1, assetSourceDirectory: sourceDirectory, counts };
  writeFileAtomically(projectRoot, '.tmp/phase2/limezu-discovery-report.json', `${JSON.stringify(report, null, 2)}\n`);
  return report;
}

async function main() {
  const { command, options } = parseArguments(process.argv.slice(2));
  const projectRoot = ensureProjectRoot(path.resolve(options['project-root'] ?? defaultProjectRoot));
  if (command === 'discover') {
    const report = discoverSources(projectRoot, options);
    console.log(`Discovered ${report.counts.files} source files (${report.counts.bytes} bytes).`);
    return;
  }
  if (command === 'prepare') {
    const mode = options.mode ?? 'auto';
    if (!['auto', 'premium', 'placeholder'].includes(mode)) throw new Error(`Unsupported mode ${JSON.stringify(mode)}.`);
    const result = await preparePremium(projectRoot, options, mode);
    const {preparePremiumCharacterHd}=await import('./prepare-character-hd.mjs');
    console.log('HD character definitions:',preparePremiumCharacterHd(projectRoot));
    console.log(result.message);
    return;
  }
  if (command === 'validate') {
    const result = await validatePreparedPack(projectRoot, options);
    console.log(result.ready ? `Premium pack validation passed (${result.assetCount} definitions).` : 'Premium pack is disabled; placeholder mode is valid.');
    return;
  }
  if (command === 'report') {
    const reportFile = resolveExistingFile(projectRoot, REPORT_PATH, 'processing report');
    process.stdout.write(fs.readFileSync(reportFile, 'utf8'));
    return;
  }
  throw new Error('Usage: node --experimental-strip-types scripts/assets/limezu-assets.mjs <discover|prepare|validate|report> [--mode=auto|premium|placeholder] [--project-root=PATH] [--asset-source-root=PATH]');
}

main().catch((error) => {
  console.error(`LimeZu asset tooling failed: ${error.message}`);
  process.exitCode = 1;
});
