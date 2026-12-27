// Run from the Harpoc repository root. Uploads the assembled evaluation APK and, when
// HARPOC_VIDEO names an MP4, the promo video. Nothing else leaves this computer.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import https from 'node:https';
import { Readable } from 'node:stream';
import assert from 'node:assert/strict';

const repo = 'supertaku/Harpoc';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const [tag, mode] = process.argv.slice(2);
const version = JSON.parse(readFileSync('app.json', 'utf8')).expo.version;
assert(
  /^\d+\.\d+\.\d+$/.test(version) &&
    tag === 'v' + version,
  'Supply v<version>, the same as in app.json',
);
assert([undefined, '--check-access', '--publish', '--link-download'].includes(mode), 'Unrecognized action');
assert.equal(git('remote', 'get-url', 'origin'), 'https://github.com/' + repo + '.git');
const sha = git('rev-parse', 'HEAD');
const prefix = 'https://api.github.com/repos/' + repo;
const uploads = 'https://uploads.github.com/repos/' + repo;
const apkDir = 'android/app/build/outputs/apk/release/';
const name = 'Harpoc-' + tag + '-arm64.apk';
const videoName = 'Harpoc-video.mp4';
const video = process.env.HARPOC_VIDEO ? readFileSync(process.env.HARPOC_VIDEO) : undefined;
if (video) assert.equal(video.toString('latin1', 4, 8), 'ftyp', 'HARPOC_VIDEO must be an MP4');
const sha256 = (data) => 'sha256:' + createHash('sha256').update(data).digest('hex');
function checkBuild() {
  const info = JSON.parse(readFileSync(apkDir + 'output-metadata.json', 'utf8'));
  assert.equal(info.applicationId, 'com.harpoc.app.uievaluation', 'Rebuild without the lock test suffix');
  assert.equal(info.variantName, 'release');
  assert.equal(info.elements.length, 1);
  assert.equal(info.elements[0].versionName, version);
  assert.equal(info.elements[0].outputFile, 'app-release.apk');
  const apk = readFileSync(apkDir + 'app-release.apk');
  const digest = sha256(apk);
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
async function request(path, method = 'GET', data, type = 'application/vnd.android.package-archive') {
  const headers = {
    Authorization: 'Bearer ' + token,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Harpoc-evaluation-release',
    'Content-Type': Buffer.isBuffer(data) ? type : 'application/json',
  };
  if (Buffer.isBuffer(data)) return upload(path, data, headers);
  const response = await fetch(prefix + path, {
    method,
    redirect: 'error',
    headers,
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(60000),
  });
  if (!response.ok) throw Error(method + ' ' + path + ' returned ' + response.status);
  return response.json();
}
// A slow connection may need many minutes. Give up only when nothing moves for two of them.
// Built-in fetch can't do this: it stops waiting for an answer after five minutes.
function upload(path, data, headers) {
  return new Promise((resolve, reject) => {
    const sending = https.request(uploads + path, { method: 'POST', headers: { ...headers, 'Content-Length': data.length } }, (response) => {
      const parts = [];
      response.on('data', (part) => parts.push(part));
      response.on('error', reject);
      response.on('end', () => {
        if (response.statusCode < 200 || response.statusCode > 299) reject(Error('POST ' + path + ' returned ' + response.statusCode));
        else resolve(JSON.parse(Buffer.concat(parts).toString('utf8')));
      });
    });
    sending.setTimeout(120000, () => sending.destroy(Error('The upload stood still for two minutes')));
    sending.on('error', reject);
    let sent = 0, told = 0;
    Readable.from((function* () {
      for (; sent < data.length; sent += 65536) {
        const percent = Math.floor((sent / data.length) * 10) * 10;
        if (percent > told) console.log('Uploaded ' + (told = percent) + '%');
        yield data.subarray(sent, sent + 65536);
      }
    })()).pipe(sending);
  });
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
  if (!target.description || target.description === 'Harpoc · A pixel town for your logins. Download the Android evaluation APK below ↓')
    update.description = 'Harpoc · A pixel town for your logins. Download the Android app below ↓';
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
const files = 'https://github.com/' + repo + '/releases/download/' + tag + '/';
const draft =
  found ??
  (await request('/releases', 'POST', {
    tag_name: tag,
    target_commitish: sha,
    name: 'Harpoc for Android · v' + version,
    draft: true,
    prerelease: false,
    body: [
      '## [⬇ Download Harpoc for Android](' + files + name + ')',
      ...(video ? ['[▶ Watch the video](' + files + videoName + ')'] : []),
      'Harpoc is a password manager that feels like a little pixel town. Every login gets its own character, and Pip the owl fills it in for you.',
      [
        '**New in this version**',
        '- Every place now fits one screen and was redrawn with its own floor plan. Everyone keeps their own spot, so you find a login at a glance.',
        '- Real logos for 53 popular apps and Philippine banks. In town you see the logo above someone’s head and no text.',
        '- Pip’s face in the corner is the new menu. Tap him for Town, My logins and Add, or hold him, slide to one and let go.',
        '- Adding a login is one easy path: what it is for, the app or website, your username, your password.',
        '- Pip fills your login in right after your fingerprint, without another question. His hello is at the top now, so the fingerprint screen doesn’t cover it.',
        '- Everyone you bring in from another app or your notes waits in New arrivals, in yellow with a NEW tag.',
        '- New anime effects on buttons, switches and the menu. Turning off Movement stops them.',
        '- Your own Harpoc ID: a card on a strap with your name, your places, passwords and notes, and how many days Pip has kept them safe. Swing it, throw it, tap it to turn it over. It’s in Settings.',
        '- How do I…? is down to 13 short lessons, for the things that are hard to find.',
      ].join('\n'),
      'New master passwords need 12 or more letters. If you already use Harpoc, your old one still opens it. Install this over the version you have to keep your logins. You need Android 12 or newer; Android 7 to 11 only gets a preview with the code `0109`.',
      'A backup made with this version doesn’t open in 0.11.2 or older. Update Harpoc there first. Older backups still open here.',
      'Your logins are locked on your phone, and Harpoc has no internet access. Removing the app removes your logins, so make a backup.',
      '[How filling works](https://github.com/' + repo + '/blob/' + tag + '/docs/AUTOFILL.md) · [Known limitations](https://github.com/' + repo + '/blob/' + tag + '/docs/KNOWN_LIMITATIONS.md) · [Third-party license notices](https://github.com/' + repo + '/tree/' + tag + '/docs/licenses)',
      'Pixel art by [LimeZu](https://limezu.itch.io/) · [Modern Interiors](https://limezu.itch.io/moderninteriors) · [Modern Exteriors](https://limezu.itch.io/modernexteriors). Motion adapted from [Sakuga VFX](https://github.com/finktheartist/sakuga-vfx).',
      'SHA-256 `' + digest.slice(7) + '`',
    ].join('\n\n'),
  }));
assert(
  draft.draft && !draft.prerelease && draft.target_commitish === sha && draft.body.includes(digest.slice(7)),
);
assert(
  draft.assets.every((a) => a.name === name || (video && a.name === videoName)),
  'Review existing draft assets',
);
const asset =
  draft.assets.find((a) => a.name === name) ??
  (await request('/releases/' + draft.id + '/assets?name=' + encodeURIComponent(name), 'POST', apk));
assert(
  asset.state === 'uploaded' && asset.size === apk.length && asset.digest === digest,
  'Draft upload did not verify',
);
if (video && !draft.assets.some((a) => a.name === videoName))
  await request('/releases/' + draft.id + '/assets?name=' + videoName, 'POST', video, 'video/mp4');
const ready = await request('/releases/' + draft.id);
const expected = [[name, digest], ...(video ? [[videoName, sha256(video)]] : [])];
const verified = (release) => release.assets.length === expected.length &&
  expected.every(([file, hash]) => release.assets.some((a) => a.name === file && a.digest === hash));
assert(ready.draft && verified(ready));
await request('/releases/' + draft.id, 'PATCH', { draft: false, prerelease: false });
const published = await request('/releases/tags/' + tag);
assert(!published.draft && !published.prerelease && verified(published));
console.log(published.html_url, files + name);
