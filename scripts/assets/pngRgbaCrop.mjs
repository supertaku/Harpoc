import { constants as zlibConstants, deflateSync, inflateSync } from 'node:zlib';

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const MAX_DECODED_BYTES = 64 * 1024 * 1024;
const CRC_TABLE = makeCrcTable();

/** Crop a rectangle from a non-interlaced, 8-bit RGBA PNG without changing pixel values. */
export function cropPngRgba(inputBytes, sourceRect) {
  if (!(Buffer.isBuffer(inputBytes) || inputBytes instanceof Uint8Array)) {
    throw new TypeError('PNG input must be a Buffer or Uint8Array.');
  }

  const image = decodePngRgba(Buffer.from(inputBytes));
  const rect = validateRectangle(sourceRect, image.width, image.height);
  const outputPixels = Buffer.allocUnsafe(rect.width * rect.height * 4);

  for (let row = 0; row < rect.height; row += 1) {
    const sourceOffset = ((rect.y + row) * image.width + rect.x) * 4;
    const targetOffset = row * rect.width * 4;
    image.pixels.copy(outputPixels, targetOffset, sourceOffset, sourceOffset + rect.width * 4);
  }

  return encodePngRgba(rect.width, rect.height, outputPixels);
}

export function decodePngRgba(bytes) {
  if (bytes.length < PNG_SIGNATURE.length || !bytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error('Input is not a PNG file.');
  }

  let offset = 8;
  let header;
  let seenPalette = false;
  let seenIdat = false;
  let endedIdat = false;
  let seenEnd = false;
  const idatParts = [];

  while (offset < bytes.length) {
    if (bytes.length - offset < 12) throw new Error('PNG has a truncated chunk header.');
    const length = bytes.readUInt32BE(offset);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    const chunkEnd = dataEnd + 4;
    if (!Number.isSafeInteger(dataEnd) || chunkEnd > bytes.length) {
      throw new Error('PNG has a truncated chunk payload.');
    }

    const typeBytes = bytes.subarray(offset + 4, offset + 8);
    if (!/^[A-Za-z]{4}$/.test(typeBytes.toString('ascii'))) {
      throw new Error('PNG contains an invalid chunk type.');
    }
    const type = typeBytes.toString('ascii');
    const data = bytes.subarray(dataStart, dataEnd);
    const storedCrc = bytes.readUInt32BE(dataEnd);
    if (crc32(bytes.subarray(offset + 4, dataEnd)) !== storedCrc) {
      throw new Error(`PNG ${type} chunk has an invalid CRC.`);
    }

    if (!header && type !== 'IHDR') throw new Error('PNG must begin with an IHDR chunk.');
    if (type === 'IHDR') {
      if (header || offset !== 8 || length !== 13) throw new Error('PNG must contain one 13-byte IHDR chunk first.');
      header = {
        width: data.readUInt32BE(0),
        height: data.readUInt32BE(4),
        bitDepth: data[8],
        colorType: data[9],
        compression: data[10],
        filter: data[11],
        interlace: data[12],
      };
    } else if (type === 'PLTE') {
      if (seenPalette || seenIdat || length < 3 || length > 768 || length % 3 !== 0) {
        throw new Error('PNG PLTE chunk is invalid or out of order.');
      }
      seenPalette = true;
    } else if (type === 'IDAT') {
      if (endedIdat || seenEnd) throw new Error('PNG IDAT chunks must be consecutive and precede IEND.');
      seenIdat = true;
      idatParts.push(data);
    } else if (type === 'IEND') {
      if (seenEnd || length !== 0 || !seenIdat) throw new Error('PNG IEND chunk is invalid or out of order.');
      seenEnd = true;
    } else {
      if (seenIdat) endedIdat = true;
      if (isCritical(typeBytes)) throw new Error(`PNG critical chunk ${type} is unsupported.`);
      if (type === 'acTL' || type === 'fcTL' || type === 'fdAT') {
        throw new Error('Animated PNG input is unsupported.');
      }
    }

    offset = chunkEnd;
    if (seenEnd) {
      if (offset !== bytes.length) throw new Error('PNG contains data after IEND.');
      break;
    }
  }

  if (!header || !seenIdat || !seenEnd) throw new Error('PNG is missing required image chunks.');
  if (header.width === 0 || header.height === 0) throw new Error('PNG dimensions must be positive.');
  if (header.bitDepth !== 8 || header.colorType !== 6 || header.compression !== 0 || header.filter !== 0 || header.interlace !== 0) {
    throw new Error('Only non-interlaced 8-bit RGBA PNGs are supported.');
  }

  const decodedByteCount = header.width * header.height * 4;
  if (!Number.isSafeInteger(decodedByteCount) || decodedByteCount > MAX_DECODED_BYTES) {
    throw new Error(`PNG decoded pixel data exceeds the ${MAX_DECODED_BYTES}-byte limit.`);
  }

  const rowBytes = header.width * 4;
  const expectedInflatedBytes = (rowBytes + 1) * header.height;
  if (!Number.isSafeInteger(expectedInflatedBytes)) throw new Error('PNG dimensions exceed the safe decode range.');
  const compressed = Buffer.concat(idatParts);
  if (compressed.length === 0) throw new Error('PNG IDAT data is empty.');

  let filtered;
  try {
    filtered = inflateSync(compressed, { maxOutputLength: expectedInflatedBytes });
  } catch (error) {
    throw new Error(`PNG image data could not be decompressed: ${error.message}`);
  }
  if (filtered.length !== expectedInflatedBytes) throw new Error('PNG image data has an invalid decompressed length.');

  const pixels = Buffer.allocUnsafe(decodedByteCount);
  for (let row = 0; row < header.height; row += 1) {
    const inputOffset = row * (rowBytes + 1);
    const filter = filtered[inputOffset];
    const inputRow = filtered.subarray(inputOffset + 1, inputOffset + 1 + rowBytes);
    const outputOffset = row * rowBytes;
    const previousOffset = outputOffset - rowBytes;
    if (filter > 4) throw new Error(`PNG row ${row} uses unsupported filter ${filter}.`);

    for (let column = 0; column < rowBytes; column += 1) {
      const left = column >= 4 ? pixels[outputOffset + column - 4] : 0;
      const up = row > 0 ? pixels[previousOffset + column] : 0;
      const upperLeft = row > 0 && column >= 4 ? pixels[previousOffset + column - 4] : 0;
      const prediction = filter === 0 ? 0
        : filter === 1 ? left
          : filter === 2 ? up
            : filter === 3 ? Math.floor((left + up) / 2)
              : paeth(left, up, upperLeft);
      pixels[outputOffset + column] = (inputRow[column] + prediction) & 0xff;
    }
  }

  return { width: header.width, height: header.height, pixels };
}

function validateRectangle(rect, imageWidth, imageHeight) {
  if (!rect || typeof rect !== 'object') throw new TypeError('Crop rectangle must be an object.');
  const { x, y, width, height } = rect;
  if (![x, y, width, height].every(Number.isSafeInteger) || x < 0 || y < 0 || width <= 0 || height <= 0) {
    throw new RangeError('Crop rectangle must use non-negative integer origins and positive integer dimensions.');
  }
  if (x + width > imageWidth || y + height > imageHeight) {
    throw new RangeError(`Crop rectangle exceeds PNG bounds ${imageWidth}x${imageHeight}.`);
  }
  return { x, y, width, height };
}

export function encodePngRgba(width, height, pixels) {
  const rowBytes = width * 4;
  const filtered = Buffer.allocUnsafe((rowBytes + 1) * height);
  for (let row = 0; row < height; row += 1) {
    const targetOffset = row * (rowBytes + 1);
    filtered[targetOffset] = 0;
    pixels.copy(filtered, targetOffset + 1, row * rowBytes, (row + 1) * rowBytes);
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;
  const compressed = deflateSync(filtered, { level: zlibConstants.Z_DEFAULT_COMPRESSION });

  return Buffer.concat([
    PNG_SIGNATURE,
    makeChunk('IHDR', header),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function makeChunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii');
  const output = Buffer.allocUnsafe(12 + data.length);
  output.writeUInt32BE(data.length, 0);
  typeBytes.copy(output, 4);
  data.copy(output, 8);
  output.writeUInt32BE(crc32(output.subarray(4, 8 + data.length)), 8 + data.length);
  return output;
}

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function makeCrcTable() {
  const table = new Uint32Array(256);
  for (let value = 0; value < table.length; value += 1) {
    let crc = value;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1);
    table[value] = crc >>> 0;
  }
  return table;
}

function isCritical(typeBytes) {
  return (typeBytes[0] & 0x20) === 0;
}

function paeth(left, up, upperLeft) {
  const estimate = left + up - upperLeft;
  const leftDistance = Math.abs(estimate - left);
  const upDistance = Math.abs(estimate - up);
  const upperLeftDistance = Math.abs(estimate - upperLeft);
  if (leftDistance <= upDistance && leftDistance <= upperLeftDistance) return left;
  return upDistance <= upperLeftDistance ? up : upperLeft;
}
