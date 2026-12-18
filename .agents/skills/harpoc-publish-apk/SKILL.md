---
name: harpoc-publish-apk
description: Build, verify, and publish a Harpoc Evaluation Android APK to supertaku/Harpoc GitHub Releases. Use for a requested APK release, dry run, or recovery of an interrupted upload.
---

# Harpoc Android evaluation releases

Run from the Harpoc root on Windows. Confirm the requested scope before external actions. A request to build locally does not authorize pushing, tagging, publishing or installing on a phone. GitHub Releases here are public. Publish only the compiled evaluation APK. Keep LimeZu originals, generated images, credentials and local captures out of Git. Preserve the in-app and release credits.

## Build and check

Read `AGENTS.md` and `docs/DEVELOPMENT.md`. Confirm `origin` is `https://github.com/supertaku/Harpoc.git`. Use a new tag matching the version in `app.json`, for example `v0.2.0-evaluation.2`. Increment Android versionCode for a new app update. Check existing tags and releases. The release helper targets the evaluation ID, uses the configured GitHub credential helper or GH_TOKEN in memory, and never needs a token printed in chat.

```powershell
$tag = 'v' + (Get-Content app.json -Raw | ConvertFrom-Json).expo.version + '-evaluation.1'
# Adjust the final ordinal to an unused number before proceeding.
git ls-remote --tags origin
node scripts/evaluation/publish-android.mjs $tag --check-access
$env:HARPOC_JAVA_HOME = "$env:ProgramFiles\Android\Android Studio\jbr"
$env:HARPOC_ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:JAVA_HOME = $env:HARPOC_JAVA_HOME
$env:HARPOC_EVALUATION_FIXTURE = 'dense'
$env:HARPOC_EVALUATION_TEST_INSTALL = '0'
$env:NODE_ENV = 'production'
npm.cmd run typecheck
npm.cmd test -- --runInBand
npm.cmd run android:evaluation
```

Check each exit status and stop on failure. Adjust the SDK and Java paths for this machine. Check the premium validator output because auto mode can disable artwork when private inputs are absent. The isolated Android project is ignored. Never prebuild over a different native identity. A separate authorized QA installation can use `HARPOC_EVALUATION_TEST_INSTALL=1` for lock tests. Rebuild with 0 before shipping.

```powershell
$apk = 'android/app/build/outputs/apk/release/app-release.apk'
$tools = Join-Path $env:HARPOC_ANDROID_HOME 'build-tools/36.0.0'
& "$tools/apksigner.bat" verify --verbose --print-certs $apk
& "$tools/aapt.exe" dump badging $apk | Select-String '^package:|^native-code:|^sdkVersion:'
node scripts/evaluation/publish-android.mjs $tag
```

Choose an installed build-tools version. Verify signature, expected signer for updates, `com.harpoc.app.uievaluation`, version, ARM64 and SHA-256. Review the release helper’s user-facing text for accuracy. Record tests and limits in `docs/IMPLEMENTATION_STATUS.md`. If the app changes, rebuild. When authorized, review staged files, commit and push main without force.

## Publish and verify

With explicit publishing authorization and a clean checkout at remote main, run `node scripts/evaluation/publish-android.mjs $tag --publish`. It uploads one APK to a draft, verifies the GitHub digest and publishes a prerelease. On interruption inspect the draft, commit, name and checksum. Retry only the same matching draft. Stop on a different commit, conflicting asset, published release or mismatched digest. Never delete or replace an existing release automatically.

Verify the tag resolves to the release commit with `git ls-remote origin "refs/tags/$tag"`. Download the public asset to a fresh ignored path and compare `Get-FileHash -Algorithm SHA256` with the local APK. Return the release page, direct download, supported architecture and prototype limitations.

## Keep the APK easy to find

Before committing, update both top README download targets, version and tag link. Use the exact tagged asset URL since evaluation prereleases are excluded from the automatic latest release link. Check the download heading, Pip image and release notes.

If the user requested a GitHub About download link, run `node scripts/evaluation/publish-android.mjs $tag --link-download` after publishing and verifying the APK. It links the latest matching release file and preserves any unrelated homepage. Verify the public repository homepage field matches the download. If metadata access fails, leave the verified release and README intact and report the issue.
