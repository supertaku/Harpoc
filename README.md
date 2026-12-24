<a href="https://github.com/supertaku/Harpoc/releases/download/v0.7.0-evaluation.1/Harpoc-v0.7.0-evaluation.1-arm64.apk"><img src="assets/pocket/pip-legacy.png" alt="Download Harpoc for Android" width="108" align="right"></a>

# [⬇ Download Harpoc for Android](https://github.com/supertaku/Harpoc/releases/download/v0.7.0-evaluation.1/Harpoc-v0.7.0-evaluation.1-arm64.apk)

**v0.7.0 · [Watch the video, release notes and checksum](https://github.com/supertaku/Harpoc/releases/tag/v0.7.0-evaluation.1)**

Harpoc is a password manager that feels like a little pixel town. Every login is looked after by its own character, and Pip the owl fills it in when you sign in to apps and websites.

> **Early version. Please use made-up logins for now.** Your logins are locked on your phone and Harpoc has no internet access, but nobody outside the project has checked its security yet. This test version is also signed with a test key, so moving to the final app will mean making a backup and bringing it in again.

## What it does

- **Keeps your logins on your phone.** They're locked with your fingerprint, face or phone lock, plus a master password only you know.
- **Fills in passwords for you.** Pip peeks in from the side, checks it's really you, and types it in. The first time, he asks which login to use, then remembers.
- **Offers to save new logins** after you sign in, and to update a password when it changes.
- **Makes strong passwords** and copies them safely. A copied password clears itself after a minute.
- **Finds anyone.** Open **My logins** for a plain list, or search and watch the right character come running.
- **Makes one locked backup file** that you can keep wherever you like.
- **Feels cosy.** 17 places, clothes, icons, sounds and Quiet Hours. Sounds and movement can both be turned off.

## Getting started

You need Android 12 or newer and a phone lock (PIN, pattern or password).

1. Open Harpoc and tap the lock. Pick a master password of 12 or more letters. A few words that make a silly picture work well. Write it down somewhere safe, because nobody can reset it for you.
2. Tap **Add** and type your first login.
3. Tap Pip, then **Filling in passwords**, and follow the ticks. Android will ask you to choose Harpoc. Chrome has a switch of its own.
4. Tap Pip, then **Lock and backup**, and make a backup. Removing Harpoc also removes your logins.

On Android 7 to 11, Harpoc is only a preview (code `0109`). Nothing you type there is kept.

## Good to know about filling

- Harpoc fills sign-in screens in apps. Filling in Chrome is built in but still being tested. Some banking apps block every password manager. Open the login in Harpoc and copy it instead.
- Websites are matched by their real address, so a look-alike site never gets your login by itself. Pages without `https` are never filled.
- Harpoc never fills one-time codes, card numbers or sign-up forms, and never presses the sign-in button for you.
- A login with a secret question isn't filled in. You can still copy it.
- On some phones Android won't let the save screen open by itself. You'll see a short message, and the login waits a couple of minutes for you to open Harpoc.

## Around town

- Drag to look about and pinch to zoom. Walk off the edge to visit the next place.
- Hold a character to move them. Drop them on **Drop to delete** to say goodbye. Deleted logins wait in **Recently deleted** for 30 days.
- The sky follows your phone's clock.
- Tap the moon for Quiet Hours, or set a daily schedule in Settings.

More: [known limitations](docs/KNOWN_LIMITATIONS.md), [security design](docs/SECURITY_DESIGN.md), [implementation status](docs/IMPLEMENTATION_STATUS.md), [test report](docs/TEST_REPORT.md), [architecture](docs/ARCHITECTURE.md).

## Development

Dependencies are installed in this workspace. Use these project scripts:

```sh
npm start
npm run typecheck
npm test
npm run validate:assets
```

When the private LimeZu sources are present and Premium mode has been prepared, also run `npm run validate:premium-assets`.

See [development commands and build profiles](docs/DEVELOPMENT.md) before running native builds. In this checkout, use `npm run android:evaluation` for the isolated Android evaluation APK; default Android and evaluation iOS commands fail closed on the evaluation-only native identity.

## Asset development

`placeholder` and synthetic `alternate` contain generated development artwork. When its private local inputs are available, the LimeZu integration prepares a selected 16×16 subset from the supplied Exteriors and Interiors files: 641 definitions. On a fresh checkout without those ignored inputs, automatic preparation disables the optional Premium provider and keeps the development app and tests usable. The animated wall candle is limited to the Premium shared home. The extracted pack versions are unverified. Original purchased files under `Harpoc Assets/` and generated premium images under `assets/generated/premium/` are excluded by `.gitignore`; see the asset integration and current implementation status for local-state details.

To build explicit JavaScript exports:

```sh
npm run export:android:placeholder -- --output-dir .tmp/phase2/export-placeholder
npm run export:android:premium -- --output-dir .tmp/phase2/export-premium
```

`auto` mode chooses the premium pack when the private source directory is available and generates a disabled premium registry otherwise. Premium mode fails when required source files are absent. Direct `npx expo ...` commands bypass npm lifecycle hooks; the standard npm `start`, `android`, `ios`, export, and `test` flows prepare assets automatically. Do not publish selected artwork or a public source archive until the catalog distribution terms are clarified.

The manifest contract and integration limits are documented in [ASSET_MANIFEST_SPEC.md](docs/ASSET_MANIFEST_SPEC.md) and [PREMIUM_ASSET_INTEGRATION.md](docs/PREMIUM_ASSET_INTEGRATION.md). The app-accessible credits list LimeZu and the official Exteriors/Interiors pages.

## Security

The game renderer receives visual data only. See the [security design](docs/SECURITY_DESIGN.md), [SQLCipher notices](docs/research/android-sqlcipher.md) and [known limitations](docs/KNOWN_LIMITATIONS.md).
