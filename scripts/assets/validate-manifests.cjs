const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const repositoryRoot = path.resolve(__dirname, '..', '..');
const assetsRoot = path.join(repositoryRoot, 'assets');
const packIds = ['placeholder', 'alternate'];

function reportIssue(packId, issuePath, code, message) {
  console.error(`${packId}: ${issuePath} [${code}] ${message}`);
}

function assertRealDirectory(directory, label) {
  const stats = fs.lstatSync(directory);
  if (stats.isSymbolicLink() || !stats.isDirectory()) {
    throw new Error(`${label} must be a directory and cannot be a symbolic link.`);
  }
}

function isContained(root, candidate) {
  const relativePath = path.relative(root, candidate);
  return relativePath === ''
    || (!path.isAbsolute(relativePath)
      && relativePath !== '..'
      && !relativePath.startsWith(`..${path.sep}`));
}

function validateTextureFile(packId, packRoot, asset) {
  const texturePath = asset.texturePath;
  const assetLabel = `assets/${asset.id ?? '(unknown)'}.texturePath`;
  const segments = texturePath.split('/');
  let candidate = packRoot;

  for (const [index, segment] of segments.entries()) {
    candidate = path.join(candidate, segment);
    if (!isContained(packRoot, candidate)) {
      reportIssue(packId, assetLabel, 'texture_path_outside_pack', 'Texture path resolves outside its pack directory.');
      return false;
    }

    let stats;
    try {
      stats = fs.lstatSync(candidate);
    } catch (error) {
      const code = error && error.code === 'ENOENT' ? 'missing_texture_file' : 'texture_file_unreadable';
      const message = code === 'missing_texture_file'
        ? `Texture file does not exist: ${texturePath}`
        : `Texture path could not be inspected: ${texturePath}`;
      reportIssue(packId, assetLabel, code, message);
      return false;
    }

    if (stats.isSymbolicLink()) {
      reportIssue(packId, assetLabel, 'texture_symlink_not_allowed', 'Texture paths cannot traverse symbolic links.');
      return false;
    }

    const isLastSegment = index === segments.length - 1;
    if (isLastSegment ? !stats.isFile() : !stats.isDirectory()) {
      const message = isLastSegment
        ? `Texture path is not a regular file: ${texturePath}`
        : `Texture path segment is not a directory: ${segment}`;
      reportIssue(packId, assetLabel, 'invalid_texture_file_type', message);
      return false;
    }
  }

  return true;
}

async function main() {
  let validateAssetManifest;
  try {
    const validatorUrl = pathToFileURL(path.join(repositoryRoot, 'src', 'assets', 'validation', 'manifest.ts'));
    ({ validateAssetManifest } = await import(validatorUrl.href));
  } catch (error) {
    console.error(`Could not load the canonical manifest validator: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  let issueCount = 0;
  const validatedPacks = [];

  try {
    assertRealDirectory(assetsRoot, 'assets');
    assertRealDirectory(path.join(assetsRoot, 'manifests'), 'assets/manifests');
  } catch (error) {
    console.error(`Asset validation could not start: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  for (const packId of packIds) {
    const relativeManifestPath = path.join('assets', 'manifests', `${packId}.json`);
    const manifestPath = path.join(repositoryRoot, relativeManifestPath);
    let manifest;

    try {
      const manifestStats = fs.lstatSync(manifestPath);
      if (manifestStats.isSymbolicLink() || !manifestStats.isFile()) {
        reportIssue(packId, relativeManifestPath, 'invalid_manifest_file', 'Manifest must be a regular file, not a symbolic link.');
        issueCount += 1;
        continue;
      }
      manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    } catch (error) {
      const code = error && error.code === 'ENOENT' ? 'missing_manifest' : 'invalid_manifest_json';
      const message = code === 'missing_manifest'
        ? 'Manifest file does not exist.'
        : `Could not read or parse manifest JSON: ${error.message || String(error)}`;
      reportIssue(packId, relativeManifestPath, code, message);
      issueCount += 1;
      continue;
    }

    const manifestIssues = validateAssetManifest(manifest);
    if (manifestIssues.length > 0) {
      for (const issue of manifestIssues) {
        reportIssue(packId, `${relativeManifestPath}:${issue.path}`, issue.code, issue.message);
      }
      issueCount += manifestIssues.length;
      continue;
    }

    if (manifest.pack.id !== packId) {
      reportIssue(
        packId,
        `${relativeManifestPath}:pack.id`,
        'pack_id_mismatch',
        `Expected pack id ${packId}, received ${manifest.pack.id}.`,
      );
      issueCount += 1;
      continue;
    }

    const packRoot = path.join(assetsRoot, packId);
    try {
      assertRealDirectory(packRoot, `assets/${packId}`);
    } catch (error) {
      reportIssue(packId, `assets/${packId}`, 'invalid_pack_directory', error.message);
      issueCount += 1;
      continue;
    }

    let packIssueCount = 0;
    for (const asset of manifest.assets) {
      if (!validateTextureFile(packId, packRoot, asset)) packIssueCount += 1;
    }

    if (packIssueCount > 0) {
      issueCount += packIssueCount;
    } else {
      validatedPacks.push({ id: packId, assetCount: manifest.assets.length });
    }
  }

  if (issueCount > 0) {
    console.error(`Asset validation failed: ${issueCount} issue(s).`);
    process.exitCode = 1;
    return;
  }

  const summary = validatedPacks
    .map(({ id, assetCount }) => `${id} (${assetCount} assets checked)`)
    .join(', ');
  console.log(`Asset validation passed: ${summary}.`);
  process.exitCode = 0;
}

main().catch((error) => {
  console.error(`Asset validation failed unexpectedly: ${error.message}`);
  process.exitCode = 1;
});
