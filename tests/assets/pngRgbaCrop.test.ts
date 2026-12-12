/// <reference types="node" />

import { spawnSync } from 'node:child_process';
import { deflateSync, inflateSync } from 'node:zlib';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from '@jest/globals';

const projectRoot = path.resolve(__dirname, '../..');
const cropModuleUrl = pathToFileURL(path.join(projectRoot, 'scripts', 'assets', 'pngRgbaCrop.mjs')).href;
const invokeCrop = `
  import fs from 'node:fs';
  const { cropPngRgba } = await import(${JSON.stringify(cropModuleUrl)});
  const input = JSON.parse(fs.readFileSync(0, 'utf8'));
  try {
    const output = cropPngRgba(Buffer.from(input.png, 'base64'), input.rect);
    process.stdout.write(output.toString('base64'));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
`;

const sourcePixels = Buffer.from([
  1, 2, 3, 0, 4, 5, 6, 255, 7, 8, 9, 127, 10, 11, 12, 64,
  11, 12, 13, 1, 14, 15, 16, 254, 17, 18, 19, 128, 20, 21, 22, 63,
  21, 22, 23, 2, 24, 25, 26, 253, 27, 28, 29, 129, 30, 31, 32, 62,
  31, 32, 33, 3, 34, 35, 36, 252, 37, 38, 39, 130, 40, 41, 42, 61,
  41, 42, 43, 4, 44, 45, 46, 251, 47, 48, 49, 131, 50, 51, 52, 60,
]);

function runCrop(png: Buffer, rect: unknown) {
  return spawnSync(process.execPath, ['--input-type=module', '-e', invokeCrop], {
    encoding: 'utf8',
    input: JSON.stringify({ png: png.toString('base64'), rect }),
  });
}

describe('cropPngRgba', () => {
  it('crops the requested RGBA pixels across all PNG row filters and encodes deterministically', () => {
    const source = makeRgbaPng(4, 5, sourcePixels, [0, 1, 2, 3, 4]);
    const rect = { x: 1, y: 1, width: 2, height: 3 };
    const first = runCrop(source, rect);
    const second = runCrop(source, rect);

    expect(first.status).toBe(0);
    expect(second.status).toBe(0);
    expect(first.stdout).toBe(second.stdout);
    expect(readRgbaPng(Buffer.from(first.stdout, 'base64'))).toEqual({
      width: 2,
      height: 3,
      pixels: Buffer.from([
        14, 15, 16, 254, 17, 18, 19, 128,
        24, 25, 26, 253, 27, 28, 29, 129,
        34, 35, 36, 252, 37, 38, 39, 130,
      ]),
    });
  });

  it('rejects a crop rectangle outside the source bounds', () => {
    const result = runCrop(makeRgbaPng(4, 5, sourcePixels, [0, 0, 0, 0, 0]), {
      x: 3,
      y: 0,
      width: 2,
      height: 1,
    });

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('exceeds PNG bounds');
  });

  it('rejects a PNG with a corrupted image-data CRC', () => {
    const png = makeRgbaPng(4, 5, sourcePixels, [0, 0, 0, 0, 0]);
    const corrupted = Buffer.from(png);
    const idatType = corrupted.indexOf(Buffer.from('IDAT'));
    corrupted[idatType + 4] ^= 0x01;
    const result = runCrop(corrupted, { x: 0, y: 0, width: 1, height: 1 });

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('invalid CRC');
  });

  it('fails closed for unsupported color type, interlacing, and row filters', () => {
    const png = makeRgbaPng(4, 5, sourcePixels, [0, 0, 0, 0, 0]);
    const rgb = updateHeaderByte(png, 9, 2);
    const interlaced = updateHeaderByte(png, 12, 1);
    const unsupportedFilter = makeRgbaPng(4, 5, sourcePixels, [5, 0, 0, 0, 0]);

    expect(runCrop(rgb, { x: 0, y: 0, width: 1, height: 1 }).stderr)
      .toContain('Only non-interlaced 8-bit RGBA PNGs are supported');
    expect(runCrop(interlaced, { x: 0, y: 0, width: 1, height: 1 }).stderr)
      .toContain('Only non-interlaced 8-bit RGBA PNGs are supported');
    expect(runCrop(unsupportedFilter, { x: 0, y: 0, width: 1, height: 1 }).stderr)
      .toContain('uses unsupported filter 5');
  });
});

function makeRgbaPng(width: number, height: number, pixels: Buffer, filters: readonly number[]): Buffer {
  const rowWidth = width * 4;
  const filtered = Buffer.alloc((rowWidth + 1) * height);
  for (let row = 0; row < height; row += 1) {
    const filter = filters[row] ?? 0;
    const rowOffset = row * (rowWidth + 1);
    filtered[rowOffset] = filter;
    for (let column = 0; column < rowWidth; column += 1) {
      const left = column >= 4 ? pixels[row * rowWidth + column - 4] : 0;
      const up = row > 0 ? pixels[(row - 1) * rowWidth + column] : 0;
      const upperLeft = row > 0 && column >= 4 ? pixels[(row - 1) * rowWidth + column - 4] : 0;
      const prediction = filter === 0 ? 0
        : filter === 1 ? left
          : filter === 2 ? up
            : filter === 3 ? Math.floor((left + up) / 2)
              : filter === 4 ? paeth(left, up, upperLeft)
                : 0;
      filtered[rowOffset + 1 + column] = (pixels[row * rowWidth + column] - prediction) & 0xff;
    }
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(filtered)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function readRgbaPng(png: Buffer): { width: number; height: number; pixels: Buffer } {
  let offset = 8;
  let width = 0;
  let height = 0;
  const idat: Buffer[] = [];
  while (offset < png.length) {
    const length = png.readUInt32BE(offset);
    const type = png.toString('ascii', offset + 4, offset + 8);
    const data = png.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      expect(data.subarray(8)).toEqual(Buffer.from([8, 6, 0, 0, 0]));
    } else if (type === 'IDAT') {
      idat.push(data);
    }
    expect(png.readUInt32BE(offset + 8 + length)).toBe(crc32(png.subarray(offset + 4, offset + 8 + length)));
    offset += length + 12;
  }

  const filtered = inflateSync(Buffer.concat(idat));
  const pixels = Buffer.alloc(width * height * 4);
  const rowWidth = width * 4;
  for (let row = 0; row < height; row += 1) {
    const sourceOffset = row * (rowWidth + 1);
    expect(filtered[sourceOffset]).toBe(0);
    filtered.copy(pixels, row * rowWidth, sourceOffset + 1, sourceOffset + 1 + rowWidth);
  }
  return { width, height, pixels };
}

function updateHeaderByte(png: Buffer, headerOffset: number, value: number): Buffer {
  const ihdrType = png.indexOf(Buffer.from('IHDR'));
  const dataStart = ihdrType + 4;
  const updatedHeader = Buffer.from(png.subarray(dataStart, dataStart + 13));
  updatedHeader[headerOffset] = value;
  const ihdrEnd = ihdrType + 4 + 13 + 4;
  return Buffer.concat([
    png.subarray(0, ihdrType - 4),
    chunk('IHDR', updatedHeader),
    png.subarray(ihdrEnd),
  ]);
}

function chunk(type: string, data: Buffer): Buffer {
  const typeBytes = Buffer.from(type, 'ascii');
  const output = Buffer.alloc(12 + data.length);
  output.writeUInt32BE(data.length, 0);
  typeBytes.copy(output, 4);
  data.copy(output, 8);
  output.writeUInt32BE(crc32(output.subarray(4, 8 + data.length)), 8 + data.length);
  return output;
}

function crc32(bytes: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function paeth(left: number, up: number, upperLeft: number): number {
  const estimate = left + up - upperLeft;
  const leftDistance = Math.abs(estimate - left);
  const upDistance = Math.abs(estimate - up);
  const upperLeftDistance = Math.abs(estimate - upperLeft);
  if (leftDistance <= upDistance && leftDistance <= upperLeftDistance) return left;
  return upDistance <= upperLeftDistance ? up : upperLeft;
}
