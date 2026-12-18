/// <reference types="node" />

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from '@jest/globals';

const projectRoot = path.resolve(__dirname, '../..');
const scriptPath = path.join(projectRoot, 'scripts', 'assets', 'limezu-assets.mjs');
const projectPackage = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8')) as {
  scripts: Record<string, string>;
};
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

  it('auto-disables Premium in a disposable checkout when private sources are absent', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'harpoc-no-art-fixture-'));
    fixtureRoots.push(root);
    writeSelection(root, {
      sourceDirectory: 'Harpoc Assets',
      sourceRoots: { exteriors: 'modern exteriors' },
      pack: { id: 'limezu', version: 'source-unverified' },
      assets: [{
        id: 'terrain.grass.default',
        category: 'terrain',
        sourcePack: 'exteriors',
        sourcePath: 'terrain/grass.png',
        outputAlias: 'textures/terrain/grass.png',
        dimensions: { width: 16, height: 16 },
      }],
      fallbacks: { default: 'terrain.grass.default' },
    });

    const result = runTool(root, 'prepare', 'auto');

    expect(result.status).toBe(0);
    expect(fs.readFileSync(path.join(root, 'src', 'assets', 'premiumAssetBundle.ts'), 'utf8'))
      .toContain('export const premiumAssetPackReady = false;');
    expect(fs.readFileSync(path.join(root, 'src', 'assets', 'premiumAssetBundle.ts'), 'utf8'))
      .not.toContain('require(');
    expect(fs.readdirSync(path.join(root, 'assets', 'generated', 'premium'))).toEqual([]);
    expect(runTool(root, 'validate').status).toBe(0);
  });

  it('runs the real npm pretest lifecycle safely in a no-art disposable checkout', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'harpoc-no-art-pretest-'));
    fixtureRoots.push(root);
    const copiedFiles = [
      'scripts/assets/limezu-assets.mjs',
      'scripts/assets/pngRgbaCrop.mjs',
      'scripts/assets/prepare-character-hd.mjs',
      'scripts/assets/limezu-selection.json',
      'src/assets/validation/manifest.ts',
      'assets/manifests/limezu.json',
      'src/assets/premiumAssetBundle.ts',
    ];
    copiedFiles.forEach((relativePath) => {
      const target = path.join(root, relativePath);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(path.join(projectRoot, relativePath), target);
    });
    fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({
      name: 'harpoc-no-art-fixture',
      version: '0.0.0',
      private: true,
      scripts: {
        pretest: projectPackage.scripts.pretest,
        'prepare:premium-assets': projectPackage.scripts['prepare:premium-assets'],
        test: 'node scripts/assets/verify-no-art.mjs',
      },
    }));
    fs.writeFileSync(path.join(root, 'scripts', 'assets', 'verify-no-art.mjs'), [
      "import fs from 'node:fs';",
      "const moduleSource = fs.readFileSync('src/assets/premiumAssetBundle.ts', 'utf8');",
      "const manifest = JSON.parse(fs.readFileSync('assets/manifests/limezu.json', 'utf8'));",
      "if (moduleSource.includes('require(') || moduleSource.includes('premiumAssetPackReady = true;') || manifest.assets.length !== 0) process.exit(1);",
    ].join('\n'));

    const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const result = spawnSync(npmCommand, ['test'], {
      cwd: root,
      encoding: 'utf8',
      shell: process.platform === 'win32',
    });

    expect(result.error).toBeUndefined();
    if (result.status !== 0) throw new Error(`${result.stdout}\n${result.stderr}`);
    expect(result.stdout).toContain('> harpoc-no-art-fixture@0.0.0 pretest');
    expect(fs.readFileSync(path.join(root, 'src', 'assets', 'premiumAssetBundle.ts'), 'utf8'))
      .not.toContain('require(');
  });

  it('runs the customization Jest suite end to end after a no-art pretest in a disposable checkout', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'harpoc-no-art-jest-'));
    fixtureRoots.push(root);
    const copiedFiles = [
      'scripts/assets/limezu-assets.mjs',
      'scripts/assets/pngRgbaCrop.mjs',
      'scripts/assets/prepare-character-hd.mjs',
      'scripts/assets/limezu-selection.json',
      'src/contracts/appearance.ts',
      'src/contracts/world.ts',
      'src/assets/types.ts',
      'src/assets/validation/manifest.ts',
      'src/assets/providers/manifestAssetProvider.ts',
      'src/assets/providers/builtInAssetProviders.ts',
      'src/assets/customization/characterCatalog.ts',
      'src/assets/premiumAssetBundle.ts',
      'src/features/customization/appearanceLabels.ts',
      'assets/manifests/placeholder.json',
      'assets/manifests/alternate.json',
      'assets/manifests/limezu.json',
      'tests/features/customization/appearanceOptions.test.ts',
    ];
    copiedFiles.forEach((relativePath) => {
      const target = path.join(root, relativePath);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(path.join(projectRoot, relativePath), target);
    });
    fs.writeFileSync(path.join(root, 'jest.config.js'), `module.exports = ${JSON.stringify({
      preset: path.join(projectRoot, 'node_modules', 'jest-expo', 'jest-preset.js'),
      testMatch: ['**/tests/**/*.test.ts'],
      modulePaths: [path.join(projectRoot, 'node_modules')],
    }, null, 2)};`);
    const optionalProviderTestPath = path.join(root, 'tests', 'optionalPremiumProvider.test.ts');
    fs.mkdirSync(path.dirname(optionalProviderTestPath), { recursive: true });
    fs.writeFileSync(optionalProviderTestPath, [
      "import { expect, it } from '@jest/globals';",
      "import { limezuAssetProvider } from '../src/assets/providers/builtInAssetProviders';",
      "it('does not expose the optional provider when no private assets are prepared', () => {",
      '  expect(limezuAssetProvider).toBeUndefined();',
      '});',
      '',
    ].join('\n'));
    const jestCliPath = path.join(projectRoot, 'node_modules', 'jest', 'bin', 'jest.js');
    const fixturePackage = {
      ...projectPackage,
      scripts: {
        pretest: projectPackage.scripts.pretest,
        'prepare:premium-assets': projectPackage.scripts['prepare:premium-assets'],
        test: `node "${jestCliPath}" --runInBand --verbose --config jest.config.js tests/features/customization/appearanceOptions.test.ts tests/optionalPremiumProvider.test.ts`,
      },
    };
    fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify(fixturePackage));

    const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const result = spawnSync(npmCommand, ['test'], {
      cwd: root,
      encoding: 'utf8',
      shell: process.platform === 'win32',
    });

    expect(result.error).toBeUndefined();
    const output = `${result.stdout}\n${result.stderr}`;
    if (result.status !== 0) throw new Error(output);
    expect(fs.readFileSync(path.join(root, 'src', 'assets', 'premiumAssetBundle.ts'), 'utf8'))
      .toContain('export const premiumAssetPackReady = false;');
  });

  it('leaves an already valid prepared pack untouched in auto mode', () => {
    const root = createProjectFixture();
    expect(runTool(root, 'prepare', 'premium').status).toBe(0);
    const generatedModulePath = path.join(root, 'src', 'assets', 'premiumAssetBundle.ts');
    const fixedDate = new Date('2000-01-01T00:00:00.000Z');
    fs.utimesSync(generatedModulePath, fixedDate, fixedDate);

    const result = runTool(root, 'prepare', 'auto');

    expect(result.status).toBe(0);
    expect(fs.statSync(generatedModulePath).mtimeMs).toBe(fixedDate.getTime());
    expect(runTool(root, 'validate').status).toBe(0);
  });

  it('preserves prior generated files when auto preparation fails on a partial source tree', () => {
    const root = createProjectFixture();
    expect(runTool(root, 'prepare', 'premium').status).toBe(0);
    const outputPath = path.join(root, 'assets', 'generated', 'premium', 'textures', 'terrain', 'grass.png');
    const previousOutput = fs.readFileSync(outputPath);
    fs.unlinkSync(path.join(root, 'Harpoc Assets', 'modern exteriors', 'source with spaces', 'grass.png'));

    const result = runTool(root, 'prepare', 'auto');

    expect(result.status).not.toBe(0);
    expect(fs.readFileSync(outputPath)).toEqual(previousOutput);
    expect(fs.readFileSync(path.join(root, 'src', 'assets', 'premiumAssetBundle.ts'), 'utf8'))
      .toContain('export const premiumAssetPackReady = true;');
  });

  it('disables Premium without deleting local generated files when private sources are absent', () => {
    const root = createProjectFixture();
    expect(runTool(root, 'prepare', 'premium').status).toBe(0);
    const outputPath = path.join(root, 'assets', 'generated', 'premium', 'textures', 'terrain', 'grass.png');
    const previousOutput = fs.readFileSync(outputPath);
    fs.rmSync(path.join(root, 'Harpoc Assets'), { recursive: true });

    const result = runTool(root, 'prepare', 'auto');

    expect(result.status).toBe(0);
    expect(fs.readFileSync(outputPath)).toEqual(previousOutput);
    expect(fs.readFileSync(path.join(root, 'src', 'assets', 'premiumAssetBundle.ts'), 'utf8'))
      .toContain('export const premiumAssetPackReady = false;');
    expect(runTool(root, 'validate').status).toBe(0);
  });

  it('rejects a traversal source path before copying it', () => {
    const root = createProjectFixture();
    const selectionFile = path.join(root, 'scripts', 'assets', 'limezu-selection.json');
    const selection = JSON.parse(fs.readFileSync(selectionFile, 'utf8'));
    selection.assets[0].sourcePath = '../outside.png';
    writeSelection(root, selection);
    expect(runTool(root, 'prepare', 'placeholder').status).toBe(0);

    const result = runTool(root, 'prepare', 'premium');

    expect(result.status).not.toBe(0);
    expect(fs.existsSync(path.join(root, 'assets', 'generated', 'premium', 'textures', 'terrain', 'grass.png'))).toBe(false);
    expect(fs.readFileSync(path.join(root, 'src', 'assets', 'premiumAssetBundle.ts'), 'utf8'))
      .toContain('export const premiumAssetPackReady = false;');
    expect(runTool(root, 'validate').status).toBe(0);
  });
});
