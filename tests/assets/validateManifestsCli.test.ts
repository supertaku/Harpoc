import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';

declare const require: (moduleName: string) => any;
declare const __dirname: string;

const fs: any = require('node:fs');
const os: any = require('node:os');
const path: any = require('node:path');
const spawnSync = require('node:child_process').spawnSync as (
  command: string,
  args: string[],
  options: { cwd: string; encoding: string; shell?: boolean },
) => { status: number | null; stdout: string; stderr: string };

type PackId = 'placeholder' | 'alternate';

interface FixtureManifest {
  readonly pack: { readonly id: string };
  readonly assets: { readonly id: string; readonly texturePath: string }[];
}

interface FixtureOptions {
  readonly mutateManifest?: (packId: PackId, manifest: any) => void;
}

interface FixtureRepository {
  readonly root: string;
}

const repositoryRoot = path.resolve(__dirname, '../..');
const packIds: readonly PackId[] = ['placeholder', 'alternate'];
let temporaryRepositories: string[] = [];

beforeEach(() => {
  temporaryRepositories = [];
});

afterEach(() => {
  for (const root of temporaryRepositories) {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

describe('validate:assets command', () => {
  it('validates both checked-in development packs through the npm command', () => {
    const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const result = spawnSync(npmCommand, ['run', 'validate:assets'], {
      cwd: repositoryRoot,
      encoding: 'utf8',
      shell: process.platform === 'win32',
    });

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Asset validation passed:');
    expect(result.stdout).toContain('placeholder (');
    expect(result.stdout).toContain('alternate (');
  });

  it('reports invalid metadata before attempting texture-file resolution', () => {
    const fixture = createFixtureRepository({
      mutateManifest: (packId, manifest) => {
        if (packId === 'placeholder') delete manifest.attribution;
      },
    });
    const result = runFixtureCommand(fixture.root);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('missing_attribution');
    expect(result.stderr).not.toContain('missing_texture_file');
  });

  it('reports malformed manifest JSON with a nonzero status', () => {
    const fixture = createFixtureRepository();
    fs.writeFileSync(
      path.join(fixture.root, 'assets', 'manifests', 'placeholder.json'),
      '{ invalid json',
    );
    const result = runFixtureCommand(fixture.root);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('invalid_manifest_json');
    expect(result.stderr).toMatch(/assets[\\/]manifests[\\/]placeholder\.json/);
  });

  it('reports a missing referenced texture with its pack and asset path', () => {
    const fixture = createFixtureRepository({
      mutateManifest: (packId, manifest) => {
        if (packId === 'placeholder') manifest.assets[0].texturePath = 'textures/missing-texture.png';
      },
    });
    const result = runFixtureCommand(fixture.root);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('placeholder: assets/');
    expect(result.stderr).toContain('missing_texture_file');
    expect(result.stderr).toContain('textures/missing-texture.png');
  });

  it('rejects a directory where a regular texture file is required', () => {
    const fixture = createFixtureRepository({
      mutateManifest: (packId, manifest) => {
        if (packId === 'placeholder') manifest.assets[0].texturePath = 'textures/not-a-file.png';
      },
    });
    const target = path.join(fixture.root, 'assets', 'placeholder', 'textures', 'not-a-file.png');
    fs.mkdirSync(target, { recursive: true });
    const result = runFixtureCommand(fixture.root);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('invalid_texture_file_type');
    expect(result.stderr).toContain('Texture path is not a regular file');
  });

  it('rejects traversal before resolving a texture outside its pack', () => {
    const fixture = createFixtureRepository({
      mutateManifest: (packId, manifest) => {
        if (packId === 'placeholder') manifest.assets[0].texturePath = '../outside.png';
      },
    });
    const result = runFixtureCommand(fixture.root);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('unsafe_texture_path');
    expect(result.stderr).not.toContain('missing_texture_file');
    expect(fs.existsSync(path.join(fixture.root, 'assets', 'outside.png'))).toBe(false);
  });

  const symlinkTest = canCreateSymlinks() ? it : it.skip;
  symlinkTest('rejects a texture symlink that points outside its pack', () => {
    const fixture = createFixtureRepository();
    const manifestPath = path.join(fixture.root, 'assets', 'manifests', 'placeholder.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as FixtureManifest;
    const texturePath = manifest.assets[0].texturePath;
    const textureTarget = path.join(fixture.root, 'assets', 'placeholder', texturePath);
    const outsideFile = path.join(fixture.root, 'outside.png');
    fs.writeFileSync(outsideFile, 'outside pack');
    fs.rmSync(textureTarget, { force: true });
    fs.symlinkSync(outsideFile, textureTarget, 'file');
    const result = runFixtureCommand(fixture.root);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('texture_symlink_not_allowed');
  });
});

function createFixtureRepository(options: FixtureOptions = {}): FixtureRepository {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'harpoc-asset-validation-'));
  temporaryRepositories.push(root);

  const scriptsDirectory = path.join(root, 'scripts', 'assets');
  const validatorDirectory = path.join(root, 'src', 'assets', 'validation');
  const manifestsDirectory = path.join(root, 'assets', 'manifests');
  fs.mkdirSync(scriptsDirectory, { recursive: true });
  fs.mkdirSync(validatorDirectory, { recursive: true });
  fs.mkdirSync(manifestsDirectory, { recursive: true });
  fs.copyFileSync(
    path.join(repositoryRoot, 'scripts', 'assets', 'validate-manifests.cjs'),
    path.join(scriptsDirectory, 'validate-manifests.cjs'),
  );
  fs.copyFileSync(
    path.join(repositoryRoot, 'src', 'assets', 'validation', 'manifest.ts'),
    path.join(validatorDirectory, 'manifest.ts'),
  );

  for (const packId of packIds) {
    const sourceManifestPath = path.join(repositoryRoot, 'assets', 'manifests', `${packId}.json`);
    const manifest = JSON.parse(fs.readFileSync(sourceManifestPath, 'utf8')) as FixtureManifest & Record<string, any>;
    const packRoot = path.join(root, 'assets', packId);
    fs.mkdirSync(packRoot, { recursive: true });

    for (const asset of manifest.assets) {
      writeFixtureTexture(packRoot, asset.texturePath);
    }

    options.mutateManifest?.(packId, manifest);
    fs.writeFileSync(
      path.join(manifestsDirectory, `${packId}.json`),
      JSON.stringify(manifest),
    );
  }

  return { root };
}

function writeFixtureTexture(packRoot: string, texturePath: string): void {
  const target = path.resolve(packRoot, texturePath);
  const relative = path.relative(packRoot, target);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) return;
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, 'fixture texture');
}

function runFixtureCommand(root: string) {
  return spawnSync(
    process.execPath,
    ['--experimental-strip-types', path.join(root, 'scripts', 'assets', 'validate-manifests.cjs')],
    { cwd: root, encoding: 'utf8' },
  );
}

function canCreateSymlinks(): boolean {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'harpoc-symlink-capability-'));
  try {
    const target = path.join(root, 'target.txt');
    const link = path.join(root, 'link.txt');
    fs.writeFileSync(target, 'target');
    fs.symlinkSync(target, link, 'file');
    return fs.lstatSync(link).isSymbolicLink();
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === 'EPERM' || code === 'EACCES' || code === 'ENOTSUP' || code === 'EOPNOTSUPP') return false;
    throw error;
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
