<a href="https://github.com/supertaku/Harpoc/releases/download/v0.6.2-evaluation.1/Harpoc-v0.6.2-evaluation.1-arm64.apk"><img src="assets/pocket/pip-legacy.png" alt="Download Harpoc for Android" width="108" align="right"></a>

# [⬇ Download Harpoc APK](https://github.com/supertaku/Harpoc/releases/download/v0.6.2-evaluation.1/Harpoc-v0.6.2-evaluation.1-arm64.apk)

**ARM64 · v0.6.2 · [Release notes and checksum](https://github.com/supertaku/Harpoc/releases/tag/v0.6.2-evaluation.1)**

Harpoc gives each login or note a character in a little pixel town. The new owl, Inspector Pip, shows you around. Tap the book on the lock screen to replay the tour.

**Use fictional accounts for this prerelease.** The Android vault is local and evaluation-signed. There is no backup or independent security audit. Keep your master password safe. Removing the app or clearing its storage erases the vault. Imported pictures are ordinary local files. Use non-sensitive images.

## Getting started

1. On Android 12+, set up a secure phone lock. Choose at least 7 characters with an uppercase letter, a lowercase letter, a number and a symbol. A longer phrase is safer. Tap the eye to check either entry. Once both match and all checks pass, tap **Continue** and follow the system prompt. Use your master password to reopen the vault if your phone lock changes. Android 7–11 supports only a temporary preview with code `0109`. Its entries disappear on lock.
2. Start in Home with three empty characters. Tap one or tap **+**. Enter a service, username and password. Tap the eye to check your typing and **Customize** to preview the look, badge and face. A question is optional.
3. Choose an image once. Still pictures open the square crop editor. GIFs keep their animation. The picker remembers your imported pictures and lets you move them between categories.
4. Use **Spaces** to create and rename areas from 17 templates. Deleting a created area moves its characters and saved details to the first area. The original templates are always available.
5. Add empty characters with **People**. Drag a resident to the exit or select a group with **Exit**. Confirming deletion removes the characters and their saved logins or notes. **Exit all** affects the current area.

## Android autofill

On Android 12+, tap Pip → **Open Android autofill settings**, then select Harpoc. Android 14+ also supports password requests through Credential Manager. Check your device's preferred password service.

Save a login and tap **Link app**. Search by name or package, verify the installed app, then confirm the link. Open a compatible native sign-in form and choose Harpoc. When Pip peeks in, verify with your fingerprint or system screen lock and select the resident. A fresh verification is required even if Harpoc is already open.

Only explicitly linked native apps with a matching signing certificate are eligible. Support depends on the individual login screen. Browser pages, WebViews, OTP fields, registration forms, notes and question-protected records are excluded. Harpoc doesn't submit forms or save credentials from another app. See [the Android compatibility review](docs/research/android-passwords.md).

## Quiet Hours

**Lighting is automatic.** Harpoc uses the phone's local time for morning (05:00), afternoon (12:00), sunset (17:00) and evening (19:00). Settings previews return to the local lighting after 18 seconds. No location access is needed.

Tap the **moon beside the lock** for silent taps, slower walks and a gentler arrival. Tap Pip → **Daily schedule** to choose start and end times in 15-minute steps. The schedule starts off. The suggested hours run from 22:00 to 07:00 local time. A manual change lasts until the next scheduled change. Pip puts on headphones and real-world lighting continues.

Use **Account marker** to distinguish repeated services with a symbol and color. Turning off login badges also hides markers on the map.

## Pocket spaces

Pinch to zoom, then pan past an edge and hold to travel. Lift or pull back to cancel. Drag a resident past an edge to move them. Interiors include a library, café, office, home, music studio and museum. Tap Pip for settings and artwork credits.

See [implementation status](docs/IMPLEMENTATION_STATUS.md), the [Phase 3 status](docs/phase3/IMPLEMENTATION_STATUS.md), the [Phase 2 status](docs/phase2/IMPLEMENTATION_STATUS.md), [test report](docs/TEST_REPORT.md), [architecture](docs/ARCHITECTURE.md), and [known limitations](docs/KNOWN_LIMITATIONS.md).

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

`placeholder` and synthetic `alternate` contain generated development artwork. When its private local inputs are available, the LimeZu integration prepares a selected 16×16 subset from the supplied Exteriors and Interiors files: 442 semantic definitions. On a fresh checkout without those ignored inputs, automatic preparation disables the optional Premium provider and keeps the development app and tests usable. The animated wall candle is limited to the Premium shared home. The extracted pack versions are unverified. Original purchased files under `Harpoc Assets/` and generated premium images under `assets/generated/premium/` are excluded by `.gitignore`; see the asset integration and current implementation status for local-state details.

To build explicit JavaScript exports:

```sh
npm run export:android:placeholder -- --output-dir .tmp/phase2/export-placeholder
npm run export:android:premium -- --output-dir .tmp/phase2/export-premium
```

`auto` mode chooses the premium pack when the private source directory is available and generates a disabled premium registry otherwise. Premium mode fails when required source files are absent. Direct `npx expo ...` commands bypass npm lifecycle hooks; the standard npm `start`, `android`, `ios`, export, and `test` flows prepare assets automatically. Do not publish selected artwork or a public source archive until the catalog distribution terms are clarified.

The manifest contract and integration limits are documented in [ASSET_MANIFEST_SPEC.md](docs/ASSET_MANIFEST_SPEC.md) and [PREMIUM_ASSET_INTEGRATION.md](docs/PREMIUM_ASSET_INTEGRATION.md). The app-accessible credits list LimeZu and the official Exteriors/Interiors pages.

## Security

The game renderer receives visual data only. See the [security design](docs/SECURITY_DESIGN.md), [SQLCipher notices](docs/research/android-sqlcipher.md) and [known limitations](docs/KNOWN_LIMITATIONS.md).
