import { afterEach, describe, expect, it } from '@jest/globals';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const projectRoot = process.cwd();
const guardScript = path.join(projectRoot, 'scripts', 'evaluation', 'guard-native-build.mjs');
const fixtureRoots: string[] = [];

function createProjectFixture(): string {
  const root = mkdtempSync(path.join(os.tmpdir(), 'harpoc-native-guard-'));
  fixtureRoots.push(root);
  return root;
}

function writeAndroidIdentity(root: string, applicationId: string): string {
  const gradleFile = path.join(root, 'android', 'app', 'build.gradle');
  mkdirSync(path.dirname(gradleFile), { recursive: true });
  writeFileSync(gradleFile, `android { namespace '${applicationId}'\n defaultConfig { applicationId '${applicationId}' } }\n`);
  return gradleFile;
}

function runGuard(root: string, platform: 'android' | 'ios', profile?: string) {
  const env = { ...process.env };
  delete env.HARPOC_BUILD_PROFILE;
  if (profile !== undefined) env.HARPOC_BUILD_PROFILE = profile;
  return spawnSync(process.execPath, [guardScript, platform, `--project-root=${root}`], {
    cwd: root,
    env,
    encoding: 'utf8',
  });
}

afterEach(() => {
  for (const root of fixtureRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('native build identity guard', () => {
  it('stops a default Android build before touching an evaluation-only native project', () => {
    const root = createProjectFixture();
    const gradleFile = writeAndroidIdentity(root, 'com.harpoc.app.uievaluation');
    const before = readFileSync(gradleFile, 'utf8');

    const result = runGuard(root, 'android');

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('evaluation-only identity');
    expect(readFileSync(gradleFile, 'utf8')).toBe(before);
  });

  it('allows the default Android command with the production project identity', () => {
    const root = createProjectFixture();
    writeAndroidIdentity(root, 'com.harpoc.app');

    const result = runGuard(root, 'android');

    expect(result.status).toBe(0);
  });

  it('requires the dedicated Android command for the evaluation profile', () => {
    const root = createProjectFixture();

    const result = runGuard(root, 'android', 'evaluation');

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('Use npm run android:evaluation');
  });

  it('fails an evaluation iOS build before native project generation', () => {
    const root = createProjectFixture();

    const result = runGuard(root, 'ios', 'evaluation');

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('Evaluation iOS builds are unsupported');
  });

  it('allows the production iOS command when no evaluation profile is selected', () => {
    const root = createProjectFixture();

    const result = runGuard(root, 'ios');

    expect(result.status).toBe(0);
  });
});
