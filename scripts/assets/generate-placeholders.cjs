const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const palettes = {
  placeholder: {
    grass: ['#648D62', '#7BA66E', '#486E53'],
    path: ['#D9C99F', '#B6A17D', '#EEE0B8'],
    wall: ['#D58B60', '#8B5C50', '#F0C989'],
    tree: ['#315C4A', '#56845A', '#75543B'],
    resident: ['#F1D5AE', '#87A8C6'],
    hair: '#684B3E',
    top: '#D18A86',
    pants: '#55759B',
    shoes: '#554B51',
    bench: ['#75523E', '#A9774F'],
  },
  alternate: {
    grass: ['#548B84', '#7AB5A0', '#34726D'],
    path: ['#E8D3B7', '#C5A98E', '#F5E6C7'],
    wall: ['#7295C8', '#526C99', '#F2D89D'],
    tree: ['#2F716B', '#70A88A', '#694D46'],
    resident: ['#F1D3B4', '#D47F6E'],
    hair: '#493D54',
    top: '#D47F6E',
    pants: '#55729C',
    shoes: '#4C5862',
    bench: ['#547F78', '#86AE95'],
  },
};

const characterPalettes = {
  skin: {
    light: '#F1D5AE',
    medium: '#C88E68',
    deep: '#80533E',
  },
  hair: {
    dark: '#302B33',
    brown: '#684B3E',
    blonde: '#D5B36C',
    red: '#A94F43',
  },
  top: {
    rose: '#D18A86',
    blue: '#5D7EA8',
    mint: '#5B9D7E',
  },
  pants: {
    blue: '#55759B',
    charcoal: '#454B58',
  },
  shoes: {
    charcoal: '#554B51',
    teal: '#4D807D',
  },
};

const fileSets = {
  placeholder: [
    ['textures/terrain/grass.png', 16, 16, 'grass'],
    ['textures/terrain/path.png', 16, 16, 'path'],
    ['textures/buildings/house-small.png', 48, 48, 'house'],
    ['textures/props/tree-oak.png', 32, 48, 'tree'],
    ['textures/props/bench-wood.png', 32, 16, 'bench'],
  ],
  alternate: [
    ['textures/terrain/grass.png', 16, 16, 'grass'],
    ['textures/terrain/path.png', 16, 16, 'path'],
    ['textures/buildings/house-small.png', 48, 48, 'house'],
    ['textures/props/tree-oak.png', 32, 48, 'tree'],
    ['textures/props/bench-wood.png', 32, 16, 'bench'],
  ],
};

const bodyLayerOrder = ['body', 'back-hair', 'pants', 'footwear', 'top', 'earrings', 'glasses', 'front-hair', 'accessory'];
const characterAssetDefinitions = [];
const characterTextureSpecs = [];

function addCharacterOption({
  id,
  filename,
  kind,
  width,
  height,
  layer,
  layerOffset,
  paletteGroup,
  body = false,
  bodyShape,
}) {
  const commonDefinition = {
    category: 'character',
    dimensions: { width, height },
    frame: { x: 0, y: 0, width, height },
    layerOrder: body ? bodyLayerOrder : [layer],
    ...(body
      ? { anchor: { x: 8, y: 30 }, bodyType: 'standard' }
      : { layerOffset, compatibleBodyTypes: ['standard'] }),
  };
  const paletteOptions = paletteGroup ? characterPalettes[paletteGroup] : undefined;
  const paletteVariants = paletteOptions
    ? Object.fromEntries(Object.keys(paletteOptions).map((name) => [name, `${id}.palette.${name}`]))
    : undefined;

  characterAssetDefinitions.push({
    id,
    texturePath: `textures/characters/${filename}`,
    ...commonDefinition,
    ...(paletteOptions
      ? { supportedPalettes: Object.keys(paletteOptions), paletteVariants }
      : {}),
  });
  characterTextureSpecs.push({ id, filename, kind, width, height, paletteGroup, bodyShape });

  if (!paletteOptions) return;
  for (const [name, color] of Object.entries(paletteOptions)) {
    const variantId = `${id}.palette.${name}`;
    const variantFilename = filename.replace(/\.png$/, `-${name}.png`);
    characterAssetDefinitions.push({
      id: variantId,
      texturePath: `textures/characters/${variantFilename}`,
      ...commonDefinition,
    });
    characterTextureSpecs.push({
      id: variantId,
      filename: variantFilename,
      kind,
      width,
      height,
      paletteGroup,
      paletteColor: color,
      bodyShape,
    });
  }
}

addCharacterOption({ id: 'character.body.standard', filename: 'body-standard.png', kind: 'resident', width: 16, height: 32, body: true, paletteGroup: 'skin' });
addCharacterOption({ id: 'character.body.round', filename: 'body-round.png', kind: 'resident-round', width: 16, height: 32, body: true, paletteGroup: 'skin', bodyShape: 'round' });
addCharacterOption({ id: 'character.hair.short', filename: 'hair-short.png', kind: 'hair', width: 16, height: 8, layer: 'front-hair', layerOffset: { x: 0, y: 0 }, paletteGroup: 'hair' });
addCharacterOption({ id: 'character.hair.curls', filename: 'hair-curls.png', kind: 'hair-curls', width: 16, height: 8, layer: 'front-hair', layerOffset: { x: 0, y: 0 }, paletteGroup: 'hair' });
addCharacterOption({ id: 'character.top.casual', filename: 'top-casual.png', kind: 'top', width: 16, height: 12, layer: 'top', layerOffset: { x: 0, y: 10 }, paletteGroup: 'top' });
addCharacterOption({ id: 'character.top.sweater', filename: 'top-sweater.png', kind: 'top-sweater', width: 16, height: 12, layer: 'top', layerOffset: { x: 0, y: 10 } });
addCharacterOption({ id: 'character.pants.jeans', filename: 'pants-jeans.png', kind: 'pants', width: 16, height: 12, layer: 'pants', layerOffset: { x: 0, y: 20 }, paletteGroup: 'pants' });
addCharacterOption({ id: 'character.pants.shorts', filename: 'pants-shorts.png', kind: 'pants-shorts', width: 16, height: 12, layer: 'pants', layerOffset: { x: 0, y: 20 } });
addCharacterOption({ id: 'character.footwear.sneakers', filename: 'footwear-sneakers.png', kind: 'shoes', width: 16, height: 6, layer: 'footwear', layerOffset: { x: 0, y: 26 }, paletteGroup: 'shoes' });
addCharacterOption({ id: 'character.footwear.boots', filename: 'footwear-boots.png', kind: 'shoes-boots', width: 16, height: 6, layer: 'footwear', layerOffset: { x: 0, y: 26 } });
addCharacterOption({ id: 'character.accessory.glasses', filename: 'accessory-glasses.png', kind: 'accessory-glasses', width: 16, height: 8, layer: 'glasses', layerOffset: { x: 0, y: 3 } });
addCharacterOption({ id: 'character.accessory.earrings', filename: 'accessory-earrings.png', kind: 'accessory-earrings', width: 16, height: 8, layer: 'earrings', layerOffset: { x: 0, y: 4 } });

const animationDirections = ['south', 'west', 'east', 'north'];
const animationSequences = [
  { state: 'idle', frameKeys: ['f0', 'f1'], duration: 700, loop: true },
  { state: 'walk', frameKeys: ['f0', 'f1', 'f2', 'f3'], duration: 120, loop: true },
];
const animationLayers = {
  body: { kind: 'resident', width: 16, height: 32 },
  top: { kind: 'top', width: 16, height: 12 },
  pants: { kind: 'pants', width: 16, height: 12 },
  footwear: { kind: 'shoes', width: 16, height: 6 },
};
const animationFrames = [];
for (const sequence of animationSequences) {
  const directions = animationDirections.filter((direction) => !(sequence.state === 'idle' && direction === 'south'));
  for (const direction of directions) {
    for (let sequenceIndex = 0; sequenceIndex < sequence.frameKeys.length; sequenceIndex += 1) {
      animationFrames.push({
        state: sequence.state,
        direction,
        frameKey: sequence.frameKeys[sequenceIndex],
        sequenceIndex,
        sheetIndex: animationFrames.length,
      });
    }
  }
}

function rgba(hex) {
  const value = hex.slice(1);
  return [0, 2, 4].map((offset) => Number.parseInt(value.slice(offset, offset + 2), 16)).concat(255);
}

function texture(width, height, kind, palette, pose, paletteColor, paletteGroup) {
  const pixels = Buffer.alloc(width * height * 4);
  const colors = { ...palette };
  if (paletteColor && paletteGroup === 'skin') colors.resident = [paletteColor, palette.resident[1]];
  if (paletteColor && paletteGroup === 'hair') colors.hair = paletteColor;
  if (paletteColor && paletteGroup === 'top') colors.top = paletteColor;
  if (paletteColor && paletteGroup === 'pants') colors.pants = paletteColor;
  if (paletteColor && paletteGroup === 'shoes') colors.shoes = paletteColor;
  const color = (hex) => rgba(hex);
  const put = (x, y, hex) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const offset = (y * width + x) * 4;
    pixels.set(color(hex), offset);
  };
  const rect = (x, y, w, h, hex) => {
    for (let py = y; py < y + h; py += 1) {
      for (let px = x; px < x + w; px += 1) put(px, py, hex);
    }
  };

  if (kind === 'grass' || kind === 'path') {
    const [base, shade, accent] = kind === 'grass' ? colors.grass : colors.path;
    rect(0, 0, width, height, base);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const seed = (x * 17 + y * 31 + (kind === 'path' ? 7 : 0)) % 13;
        if (seed === 0) put(x, y, shade);
        if (seed === 5) put(x, y, accent);
      }
    }
  } else if (kind === 'house') {
    const [wall, roof, trim] = colors.wall;
    rect(5, 16, 38, 29, wall);
    for (let row = 0; row < 17; row += 1) {
      const inset = Math.floor(row * 0.9);
      rect(2 + inset, 3 + row, 44 - inset * 2, 1, roof);
    }
    rect(21, 31, 8, 14, roof);
    rect(10, 23, 8, 8, trim);
    rect(31, 23, 8, 8, trim);
    put(28, 38, '#FFF0C8');
  } else if (kind === 'tree') {
    const [leaf, highlight, trunk] = colors.tree;
    rect(13, 29, 7, 18, trunk);
    for (let y = 3; y < 35; y += 1) {
      for (let x = 2; x < 30; x += 1) {
        const dx = x - 16;
        const dy = y - 19;
        if (dx * dx + dy * dy < 185) put(x, y, (x + y) % 7 === 0 ? highlight : leaf);
      }
    }
  } else if (kind === 'bench') {
    const [leg, seat] = colors.bench;
    rect(4, 5, 24, 5, seat);
    rect(6, 10, 3, 5, leg);
    rect(23, 10, 3, 5, leg);
    rect(3, 3, 26, 2, leg);
  } else if (kind === 'resident' || kind === 'resident-round') {
    const [skin, accent] = colors.resident;
    const stride = pose?.state === 'walk' ? [-1, 0, 1, 0][pose.sequenceIndex] : 0;
    if (kind === 'resident-round') {
      rect(4, 3, 8, 7, skin);
      rect(4, 10, 8, 2, '#453C3C');
      rect(2 + stride, 12, 2, 9, skin);
      rect(12 - stride, 12, 2, 9, skin);
      rect(4, 12, 8, 16, skin);
      rect(3, 29, 5, 2, accent);
      rect(9, 29, 5, 2, accent);
    } else {
      rect(5, 3, 6, 6, skin);
      rect(5, 9, 6, 2, '#453C3C');
      rect(3 + stride, 11, 2, 10, skin);
      rect(11 - stride, 11, 2, 10, skin);
      rect(5, 11, 6, 17, skin);
      rect(3, 29, 5, 2, accent);
      rect(9, 29, 5, 2, accent);
    }
    const blinking = pose?.state === 'idle' && pose.sequenceIndex === 1;
    if (!blinking && pose?.direction === 'south') {
      put(7, 6, '#3E3939');
      put(9, 6, '#3E3939');
    } else if (!blinking && pose?.direction === 'east') {
      put(10, 6, '#3E3939');
    } else if (!blinking && pose?.direction === 'west') {
      put(5, 6, '#3E3939');
    } else if (!pose) {
      put(7, 6, '#3E3939');
      put(9, 6, '#3E3939');
    }
  } else if (kind === 'hair' || kind === 'hair-curls') {
    if (kind === 'hair-curls') {
      rect(4, 1, 8, 2, colors.hair);
      rect(2, 3, 3, 3, colors.hair);
      rect(5, 2, 3, 4, colors.hair);
      rect(8, 2, 3, 4, colors.hair);
      rect(11, 3, 3, 3, colors.hair);
      put(3, 6, colors.hair);
      put(12, 6, colors.hair);
    } else {
      rect(4, 1, 8, 2, colors.hair);
      rect(3, 2, 10, 4, colors.hair);
      put(4, 6, colors.hair);
      put(11, 6, colors.hair);
    }
  } else if (kind === 'top') {
    rect(4, 1, 8, 10, colors.top);
    const stride = pose?.state === 'walk' ? [-1, 0, 1, 0][pose.sequenceIndex] : 0;
    rect(2 + stride, 3, 3, 5, colors.top);
    rect(11 - stride, 3, 3, 5, colors.top);
    put(7, 4, '#F2D5AA');
  } else if (kind === 'top-sweater') {
    rect(4, 1, 8, 10, colors.top);
    const stride = pose?.state === 'walk' ? [-1, 0, 1, 0][pose.sequenceIndex] : 0;
    rect(2 + stride, 2, 3, 7, colors.top);
    rect(11 - stride, 2, 3, 7, colors.top);
    rect(6, 1, 4, 2, '#E8D3B7');
    for (let x = 5; x < 11; x += 1) put(x, 7, '#E8D3B7');
  } else if (kind === 'pants-shorts') {
    rect(4, 1, 8, 5, colors.pants);
    rect(4, 6, 4, 3, colors.pants);
    rect(9, 6, 4, 3, colors.pants);
    put(8, 3, '#9CB4CE');
  } else if (kind === 'pants') {
    rect(4, 1, 8, 5, colors.pants);
    const stride = pose?.state === 'walk' ? [-1, 0, 1, 0][pose.sequenceIndex] : 0;
    rect(4 + stride, 6, 4, 6, colors.pants);
    rect(9 - stride, 6, 4, 6, colors.pants);
    put(8, 3, '#9CB4CE');
  } else if (kind === 'accessory-glasses') {
    rect(4, 3, 4, 3, '#302B33');
    rect(9, 3, 4, 3, '#302B33');
    rect(5, 4, 2, 1, '#8AB4C5');
    rect(10, 4, 2, 1, '#8AB4C5');
    put(8, 4, '#302B33');
    put(3, 4, '#302B33');
    put(13, 4, '#302B33');
  } else if (kind === 'accessory-earrings') {
    put(3, 3, '#E7BE6E');
    put(12, 3, '#E7BE6E');
    put(3, 4, '#FFF0C8');
    put(12, 4, '#FFF0C8');
  } else if (kind === 'shoes') {
    const stride = pose?.state === 'walk' ? [-1, 0, 1, 0][pose.sequenceIndex] : 0;
    rect(2 + stride, 2, 5, 3, colors.shoes);
    rect(9 - stride, 2, 5, 3, colors.shoes);
    put(3, 5, '#D7C99F');
    put(10, 5, '#D7C99F');
  } else if (kind === 'shoes-boots') {
    rect(2, 1, 5, 4, colors.shoes);
    rect(9, 1, 5, 4, colors.shoes);
    rect(1, 5, 6, 1, '#D7C99F');
    rect(9, 5, 6, 1, '#D7C99F');
  }

  return pixels;
}

const crcTable = Array.from({ length: 256 }, (_, value) => {
  let crc = value;
  for (let bit = 0; bit < 8; bit += 1) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  return crc >>> 0;
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const name = Buffer.from(type);
  const body = Buffer.concat([name, data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function png(width, height, rgbaPixels) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  const rows = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * (width * 4 + 1);
    rows[rowOffset] = 0;
    rgbaPixels.copy(rows, rowOffset + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function animationSheet(layer, palette) {
  const { kind, width, height } = animationLayers[layer];
  const pixels = Buffer.alloc(width * animationFrames.length * height * 4);
  animationFrames.forEach((frame, sheetIndex) => {
    const framePixels = texture(width, height, kind, palette, frame);
    for (let y = 0; y < height; y += 1) {
      const sourceOffset = y * width * 4;
      const destinationOffset = (y * width * animationFrames.length + sheetIndex * width) * 4;
      framePixels.copy(pixels, destinationOffset, sourceOffset, sourceOffset + width * 4);
    }
  });
  return png(width * animationFrames.length, height, pixels);
}

function animationAssetId(layer, frame) {
  return `character.animation.${layer}.${frame.state}.${frame.direction}.${frame.frameKey}`;
}

function writeCharacterManifest(packId) {
  const manifestPath = path.join(root, 'assets', 'manifests', `${packId}.json`);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const appearancePrefixes = [
    'character.body.',
    'character.hair.',
    'character.top.',
    'character.pants.',
    'character.footwear.',
    'character.accessory.',
  ];
  manifest.assets = manifest.assets
    .filter((asset) => !appearancePrefixes.some((prefix) => asset.id.startsWith(prefix)))
    .concat(characterAssetDefinitions);
  manifest.layers = bodyLayerOrder;
  manifest.characterCombinations = [
    {
      id: `${packId}-standard-default`,
      bodyAssetId: 'character.body.standard',
      outfitAssetIds: ['character.top.casual', 'character.pants.jeans', 'character.footwear.sneakers'],
    },
    {
      id: `${packId}-round-default`,
      bodyAssetId: 'character.body.round',
      outfitAssetIds: ['character.top.casual', 'character.pants.jeans', 'character.footwear.sneakers'],
    },
  ];
  manifest.pack.version = '1.2.0';
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
}

// The generator owns the character.animation.* manifest namespace in the built-in packs.
function writeAnimationManifest(packId) {
  const manifestPath = path.join(root, 'assets', 'manifests', `${packId}.json`);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const baseBody = manifest.assets.find((asset) => asset.id === 'character.body.standard');
  if (!baseBody) throw new Error(`Cannot generate animations without character.body.standard in ${manifestPath}`);

  const animationAssets = [];
  for (const [layer, definition] of Object.entries(animationLayers)) {
    const texturePath = `textures/characters/animation-${layer}.png`;
    for (const frame of animationFrames) {
      const asset = {
        id: animationAssetId(layer, frame),
        category: 'character',
        texturePath,
        dimensions: {
          width: definition.width * animationFrames.length,
          height: definition.height,
        },
        frame: {
          x: frame.sheetIndex * definition.width,
          y: 0,
          width: definition.width,
          height: definition.height,
        },
        layerOrder: layer === 'body' ? baseBody.layerOrder : [layer === 'footwear' ? 'footwear' : layer],
        ...(layer === 'body'
          ? { anchor: { x: 8, y: 30 }, bodyType: baseBody.bodyType }
          : {
              layerOffset: { x: 0, y: { top: 10, pants: 20, footwear: 26 }[layer] },
              compatibleBodyTypes: ['standard'],
            }),
      };
      animationAssets.push(asset);
    }
  }

  const animations = [];
  for (const sequence of animationSequences) {
    const directions = animationDirections.filter((direction) => !(sequence.state === 'idle' && direction === 'south'));
    for (const direction of directions) {
      const frames = animationFrames.filter((frame) => frame.state === sequence.state && frame.direction === direction);
      animations.push({
        id: `animation.${sequence.state}.${direction}`,
        direction,
        frames: frames.map((frame) => animationAssetId('body', frame)),
        duration: sequence.duration,
        loop: sequence.loop,
        layerFrames: Object.fromEntries(
          ['top', 'pants', 'footwear'].map((layer) => [layer, frames.map((frame) => animationAssetId(layer, frame))]),
        ),
      });
    }
  }

  manifest.assets = manifest.assets.filter((asset) => !asset.id.startsWith('character.animation.')).concat(animationAssets);
  manifest.animations = (manifest.animations ?? [])
    .filter((animation) => !/^animation\.(idle|walk)\./.test(animation.id))
    .concat(
      {
        id: 'animation.idle.south',
        direction: 'south',
        frames: ['character.body.standard'],
        duration: 1000,
        loop: true,
      },
      animations,
    );
  manifest.pack.version = '1.2.0';
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
}

const root = process.cwd();
const onlyAsset = process.argv[2] ? path.resolve(root, process.argv[2]) : null;
for (const [packId, files] of Object.entries(fileSets)) {
  for (const [relativePath, width, height, kind] of files) {
    const destination = path.join(root, 'assets', packId, relativePath);
    if (onlyAsset && destination !== onlyAsset) continue;
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, png(width, height, texture(width, height, kind, palettes[packId])));
  }

  for (const spec of characterTextureSpecs) {
    const destination = path.join(root, 'assets', packId, 'textures/characters', spec.filename);
    if (onlyAsset && destination !== onlyAsset) continue;
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(
      destination,
      png(spec.width, spec.height, texture(
        spec.width,
        spec.height,
        spec.kind,
        palettes[packId],
        undefined,
        spec.paletteColor,
        spec.paletteGroup,
      )),
    );
  }

  for (const layer of Object.keys(animationLayers)) {
    const destination = path.join(root, 'assets', packId, `textures/characters/animation-${layer}.png`);
    if (onlyAsset && destination !== onlyAsset) continue;
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, animationSheet(layer, palettes[packId]));
  }

  if (!onlyAsset) {
    writeCharacterManifest(packId);
    writeAnimationManifest(packId);
  }
}
