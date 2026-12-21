// Run from the Harpoc repository root. Only the assembled evaluation APK is uploaded.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const repo = 'supertaku/Harpoc';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const [tag, mode] = process.argv.slice(2);
const version = JSON.parse(readFileSync('app.json', 'utf8')).expo.version;
assert(
  /^\d+\.\d+\.\d+$/.test(version) &&
    tag?.startsWith('v' + version + '-evaluation.') &&
    /^v\d+\.\d+\.\d+-evaluation\.\d+$/.test(tag),
  'Supply v<version>-evaluation.<number>',
);
assert([undefined, '--check-access', '--publish', '--link-download'].includes(mode), 'Unrecognized action');
assert.equal(git('remote', 'get-url', 'origin'), 'https://github.com/' + repo + '.git');
const sha = git('rev-parse', 'HEAD');
const prefix = 'https://api.github.com/repos/' + repo;
const uploads = 'https://uploads.github.com/repos/' + repo;
const apkDir = 'android/app/build/outputs/apk/release/';
const name = 'Harpoc-' + tag + '-arm64.apk';
function checkBuild() {
  const info = JSON.parse(readFileSync(apkDir + 'output-metadata.json', 'utf8'));
  assert.equal(info.applicationId, 'com.harpoc.app.uievaluation', 'Rebuild without the lock test suffix');
  assert.equal(info.variantName, 'release');
  assert.equal(info.elements.length, 1);
  assert.equal(info.elements[0].versionName, version);
  assert.equal(info.elements[0].outputFile, 'app-release.apk');
  const apk = readFileSync(apkDir + 'app-release.apk');
  const digest = 'sha256:' + createHash('sha256').update(apk).digest('hex');
  console.log(name, sha, apk.length, digest);
  return { apk, digest };
}
if (!mode) {
  checkBuild();
  process.exit(0);
}
if (mode === '--publish') {
  assert.equal(git('branch', '--show-current'), 'main');
  assert.equal(git('status', '--porcelain'), '', 'Commit or separate local changes first');
  assert.equal(git('ls-remote', 'origin', 'refs/heads/main').split(/\s/)[0], sha);
}

// Use Git's configured credential helper in memory. Never print credentials,
// pass them in argv or follow a redirect with the authenticated request.
function authorization() {
  if (process.env.GH_TOKEN) return process.env.GH_TOKEN;
  const result = execFileSync('git', ['credential', 'fill'], {
    encoding: 'utf8',
    input: 'protocol=https\nhost=github.com\npath=' + repo + '.git\n\n',
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' },
    stdio: ['pipe', 'pipe', 'ignore'],
  });
  return result.match(/^password=([^\r\n]+)/m)?.[1];
}
const token = authorization();
assert(token, 'Sign in to GitHub with a credential helper or provide GH_TOKEN.');
async function request(path, method = 'GET', data) {
  const binary = Buffer.isBuffer(data);
  const response = await fetch((binary ? uploads : prefix) + path, {
    method,
    redirect: 'error',
    headers: {
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Harpoc-evaluation-release',
      'Content-Type': binary ? 'application/vnd.android.package-archive' : 'application/json',
    },
    body: binary ? data : JSON.stringify(data),
    signal: AbortSignal.timeout(240000),
  });
  if (!response.ok) throw Error(method + ' ' + path + ' returned ' + response.status);
  return response.json();
}
const target = await request('');
assert.equal(target.full_name, repo);
assert.equal(target.permissions?.push, true, 'GitHub write permission required');
const releases = await request('/releases?per_page=100');
const found = releases.find((r) => r.tag_name === tag);
console.log(
  target.full_name,
  target.visibility,
  found ? (found.draft ? 'existing draft' : 'already published') : 'no matching release',
);
// Explicitly opt in to a homepage link. Never overwrite an unrelated site or description.
if (mode === '--link-download') {
  const { digest } = checkBuild();
  const latest = releases.find((release) => !release.draft);
  assert(found && !found.draft && found.id === latest?.id && found.target_commitish === sha);
  const url = 'https://github.com/' + repo + '/releases/download/' + tag + '/' + name;
  assert(found.assets.some((asset) => asset.browser_download_url === url && asset.digest === digest));
  const managed = releases.some((r) =>
    r.assets.some((a) => a.name.endsWith('.apk') && target.homepage === a.browser_download_url),
  );
  assert(!target.homepage || managed, 'Keep existing homepage intact');
  const update = { homepage: url };
  if (!target.description)
    update.description = 'Harpoc · A pixel town for your logins. Download the Android evaluation APK below ↓';
  const updated = await request('', 'PATCH', update);
  assert.equal(updated.homepage, url);
  console.log('GitHub About link:', updated.homepage);
  process.exit(0);
}
if (mode !== '--publish') process.exit(0);
const { apk, digest } = checkBuild();
if (found)
  assert(
    found.draft && found.target_commitish === sha,
    'Refusing to change an existing release or another commit',
  );
else assert.equal(git('ls-remote', 'origin', 'refs/tags/' + tag), '', 'Tag already exists');
const draft =
  found ??
  (await request('/releases', 'POST', {
    tag_name: tag,
    target_commitish: sha,
    name: 'Download Harpoc APK · v' + version + ' · Android evaluation',
    draft: true,
    prerelease: true,
    body: [
      '[Download Harpoc for Android 7+ (ARM64 APK)](https://github.com/' +
        repo +
        '/releases/download/' +
        tag +
        '/' +
        name +
        ')',
      'Harpoc now opens with a close-up of Inspector Pip, the owl on the new Android app icon. Start with Home and three unassigned residents. Create, rename and remove spaces from 17 templates. Deleting a created space moves its residents home. Exiting a character permanently deletes its saved login or note.',
      'On Android 12+, the master password dialog checks each requirement as you type. Use at least 7 characters with uppercase and lowercase letters, a number and a symbol. Tap the eye to check either field. Existing vaults keep their original passwords. Older Android devices have a temporary preview only, passcode `0109`.',
      'Choose Harpoc in Android password settings, then save a login and link a verified native app. Confirm with a fingerprint or system screen lock and choose the account. Android 14+ also supports Credential Manager. Some apps and sign-in methods are incompatible.',
      '**Use fictional data for this prerelease.** Evaluation signing, no independent audit and no backup. Uninstalling erases the vault. Pictures are ordinary local files.',
      '[Compatibility and security notes](https://github.com/' + repo + '/blob/' + tag + '/docs/research/android-passwords.md) · [Third-party license notices](https://github.com/' + repo + '/tree/' + tag + '/docs/licenses)',
      'Pixel art by [LimeZu](https://limezu.itch.io/) · [Modern Interiors](https://limezu.itch.io/moderninteriors) · [Modern Exteriors](https://limezu.itch.io/modernexteriors). Motion adapted from [Sakuga VFX](https://github.com/finktheartist/sakuga-vfx).',
      'SHA-256 `' + digest.slice(7) + '`',
    ].join('\n\n'),
  }));
assert(
  draft.draft && draft.prerelease && draft.target_commitish === sha && draft.body.includes(digest.slice(7)),
);
assert(
  draft.assets.length === 0 || (draft.assets.length === 1 && draft.assets[0].name === name),
  'Review existing draft assets',
);
const asset =
  draft.assets[0] ??
  (await request('/releases/' + draft.id + '/assets?name=' + encodeURIComponent(name), 'POST', apk));
assert(
  asset.state === 'uploaded' && asset.size === apk.length && asset.digest === digest,
  'Draft upload did not verify',
);
const ready = await request('/releases/' + draft.id);
assert(ready.draft && ready.assets.length === 1 && ready.assets[0].digest === digest);
await request('/releases/' + draft.id, 'PATCH', { draft: false, prerelease: true });
const published = await request('/releases/tags/' + tag);
assert(!published.draft && published.prerelease && published.assets[0].digest === digest);
console.log(published.html_url, published.assets[0].browser_download_url);
