/// <reference types="node" />

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from '@jest/globals';

const projectRoot = path.resolve(__dirname, '../..');
const scriptPath = path.join(projectRoot, 'scripts', 'assets', 'limezu-assets.mjs');
const sourcePng = fs.readFileSync(path.join(projectRoot, 'assets', 'placeholder', 'textures', 'terrain', 'grass.png'));
const fixtureRoots: string[] = [];

function createProjectFixture(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'harpoc premium fixture '));
  fixtureRoots.push(root);
  fs.mkdirSync(path.join(root, 'scripts', 'assets'), { recursive: true });
  fs.mkdirSync(path.join(root, 'Harpoc Assets', 'modern exteriors', 'source with spaces'), { recursive: true });
  fs.writeFileSync(path.join(root, 'Harpoc Assets', 'modern exteriors', 'source with spaces', 'grass.png'), sourcePng);
  writeSelection(root, {
    sourceDirectory: 'Harpoc Assets',
    sourceRoots: { exteriors: 'modern exteriors' },
    pack: { id: 'limezu', version: 'source-unverified' },
    assets: [{
      id: 'terrain.grass.default',
      category: 'terrain',
      sourcePack: 'exteriors',
      sourcePath: 'source with spaces/grass.png',
      outputAlias: 'textures/terrain/grass.png',
      dimensions: { width: 16, height: 16 },
      frame: { x: 0, y: 0, width: 16, height: 16 },
    }],
    fallbacks: { default: 'terrain.grass.default', terrain: 'terrain.grass.default' },
  });
  return root;
}

function writeSelection(root: string, selection: Record<string, unknown>): void {
  fs.mkdirSync(path.join(root, 'scripts', 'assets'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'scripts', 'assets', 'limezu-selection.json'),
    JSON.stringify({ schemaVersion: 1, ...selection }),
  );
}

function runTool(root: string, command: string, mode?: string) {
  const args = [
    '--experimental-strip-types',
    scriptPath,
    command,
    `--project-root=${root}`,
  ];
  if (mode) args.push(`--mode=${mode}`);
  return spawnSync(process.execPath, args, { cwd: projectRoot, encoding: 'utf8' });
}

afterEach(() => {
  for (const root of fixtureRoots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

describe('LimeZu premium asset preparation', () => {
  it('copies selected PNG bytes unchanged and writes a static semantic registry', () => {
    const root = createProjectFixture();
    const sourcePath = path.join(root, 'Harpoc Assets', 'modern exteriors', 'source with spaces', 'grass.png');
    const sourceHashBefore = createHash('sha256').update(fs.readFileSync(sourcePath)).digest('hex');

    const result = runTool(root, 'prepare', 'premium');

    expect(result.status).toBe(0);
    const outputPath = path.join(root, 'assets', 'generated', 'premium', 'textures', 'terrain', 'grass.png');
    expect(fs.readFileSync(outputPath)).toEqual(sourcePng);
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'assets', 'manifests', 'limezu.json'), 'utf8'));
    expect(manifest.pack.id).toBe('limezu');
    expect(manifest.assets).toEqual([expect.objectContaining({
      id: 'terrain.grass.default',
      texturePath: 'textures/terrain/grass.png',
      dimensions: { width: 16, height: 16 },
      frame: { x: 0, y: 0, width: 16, height: 16 },
    })]);
    const generatedModule = fs.readFileSync(path.join(root, 'src', 'assets', 'premiumAssetBundle.ts'), 'utf8');
    expect(generatedModule).toContain('export const premiumAssetPackReady = true;');
    expect(generatedModule).toContain('"terrain.grass.default": require("../../assets/generated/premium/textures/terrain/grass.png")');
    const report = JSON.parse(fs.readFileSync(path.join(root, '.tmp', 'phase2', 'limezu-processing-report.json'), 'utf8'));
    expect(report.assets[0].sourceSha256).toBe(sourceHashBefore);
    expect(report.assets[0].outputSha256).toBe(sourceHashBefore);
    expect(createHash('sha256').update(fs.readFileSync(sourcePath)).digest('hex')).toBe(sourceHashBefore);
  });

  it('crops only the configured source rectangle and records input and output metadata', () => {
    const root = createProjectFixture();
    const selectionFile = path.join(root, 'scripts', 'assets', 'limezu-selection.json');
    const selection = JSON.parse(fs.readFileSync(selectionFile, 'utf8'));
    selection.assets[0].sourceRect = { x: 2, y: 3, width: 8, height: 7 };
    selection.assets[0].dimensions = { width: 8, height: 7 };
    selection.assets[0].frame = { x: 0, y: 0, width: 8, height: 7 };
    writeSelection(root, selection);

    const result = runTool(root, 'prepare', 'premium');

    expect(result.status).toBe(0);
    const outputPath = path.join(root, 'assets', 'generated', 'premium', 'textures', 'terrain', 'grass.png');
    const outputBytes = fs.readFileSync(outputPath);
    expect(outputBytes.readUInt32BE(16)).toBe(8);
    expect(outputBytes.readUInt32BE(20)).toBe(7);
    const report = JSON.parse(fs.readFileSync(path.join(root, '.tmp', 'phase2', 'limezu-processing-report.json'), 'utf8'));
    expect(report.assets[0]).toEqual(expect.objectContaining({
      sourceDimensions: { width: 16, height: 16 },
      sourceRect: { x: 2, y: 3, width: 8, height: 7 },
      dimensions: { width: 8, height: 7 },
    }));
    expect(report.assets[0].outputSha256).not.toBe(report.assets[0].sourceSha256);
    expect(runTool(root, 'validate').status).toBe(0);
  });

  it('keeps placeholder mode disabled without requiring the private source pack', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'harpoc-placeholder-fixture-'));
    fixtureRoots.push(root);
    fs.mkdirSync(path.join(root, 'scripts', 'assets'), { recursive: true });
    writeSelection(root, {
      sourceDirectory: 'Harpoc Assets',
      sourceRoots: { exteriors: 'modern exteriors' },
      pack: { id: 'limezu', version: 'source-unverified' },
      assets: [],
      fallbacks: { default: 'terrain.grass.default' },
    });

    const result = runTool(root, 'prepare', 'placeholder');

    expect(result.status).toBe(0);
    expect(fs.readFileSync(path.join(root, 'src', 'assets', 'premiumAssetBundle.ts'), 'utf8'))
      .toContain('export const premiumAssetPackReady = false;');
    expect(JSON.parse(fs.readFileSync(path.join(root, 'assets', 'manifests', 'limezu.json'), 'utf8')).assets).toEqual([]);
    expect(runTool(root, 'validate').status).toBe(0);
  });

  it('rejects a traversal source path before copying it', () => {
    const root = createProjectFixture();
    const selectionFile = path.join(root, 'scripts', 'assets', 'limezu-selection.json');
    const selection = JSON.parse(fs.readFileSync(selectionFile, 'utf8'));
    selection.assets[0].sourcePath = '../outside.png';
    writeSelection(root, selection);

    const result = runTool(root, 'prepare', 'premium');

    expect(result.status).not.toBe(0);
    expect(fs.existsSync(path.join(root, 'assets', 'generated', 'premium', 'textures', 'terrain', 'grass.png'))).toBe(false);
    expect(fs.readFileSync(path.join(root, 'src', 'assets', 'premiumAssetBundle.ts'), 'utf8'))
      .toContain('export const premiumAssetPackReady = false;');
    expect(runTool(root, 'validate').status).toBe(0);
  });
});
