<a href="https://github.com/supertaku/Harpoc/releases/download/v0.4.0-evaluation.1/Harpoc-v0.4.0-evaluation.1-arm64.apk"><img src="assets/pocket/pip-quiet.png" alt="Download Harpoc for Android" width="108" align="right"></a>

# [⬇ Download Harpoc APK](https://github.com/supertaku/Harpoc/releases/download/v0.4.0-evaluation.1/Harpoc-v0.4.0-evaluation.1-arm64.apk)

**Android 7+ · ARM64 · v0.4.0**<br>
**Passcode `0109`** · [Release notes and checksum](https://github.com/supertaku/Harpoc/releases/tag/v0.4.0-evaluation.1)

Harpoc is a password manager prototype that presents service accounts as customizable residents in a pixel-art community. Use fictional details only. This evaluation app discards demo logins and changes on lock or background.

## Quiet Hours

**Lighting is automatic.** Harpoc uses the phone's local time for morning (05:00), afternoon (12:00), sunset (17:00) and evening (19:00). Settings previews return to the local lighting after 18 seconds. No location access is needed.

Tap the **moon beside the lock** for silent taps, slower walks and a gentler arrival. Tap Pip → **Daily schedule** to choose start and end times in 15-minute steps. The schedule starts off. The suggested hours run from 22:00 to 07:00 local time. A manual change lasts until the next scheduled change. Pip puts on headphones and real-world lighting continues.

Use **Account marker** in the badge editor to distinguish repeated services with a symbol and color. Try the two Gmail residents. Markers appear above residents, in search and on the card. Like other evaluation edits they clear on lock. Turning off login badges also hides markers on the map.

## Pocket spaces

Tap the lock and enter `0109` each session. The code is public. On a fresh install, it opens the evaluation directly. If you already use symbols or biometrics, the extra check stays on. Tap Pip in town to manage it in Settings. Your selected method, symbol sequence and one-minute pause after three wrong symbol attempts persist on the device.

Each of the twelve communities follows the phone clock. In Settings, tap Morning, Afternoon, Sunset or Evening to preview the lighting for 18 seconds. Sound effects can be muted independently. Look for families, pairs of colleagues, students and runners. One character speaks at a time. Other characters respond with expressions and movement.

Tap Pip on the lock screen for tips. Tap an unassigned pedestrian to give them a fictional note or select + → Write a note instead. The optional nickname is searchable. Notes stay in memory and clear on lock or background, just like fictional logins. Search by nickname, email, service or space. Select a result to watch the resident arrive on the pad, then use the eye to reveal its fictional password for 12 seconds. Try the plus button to add a demo login with an optional question. Three incorrect answers send that resident running for a minute.

Open the layers button to pick or create a space. Each map spans three phone widths by three phone heights. Pinch to zoom. Pan past an edge and hold for the ring to fill to travel. Lift or pull back to cancel. Drag a resident toward an edge and hold to scroll. Drop beyond the edge to move. Everyday is an overview of all accounts, six at a time. Tap Pip in the village to switch login badges on or off, try tilt, read credits or explore the separate full town. Passersby have no login badges or data. The local visibility preference survives locking. The twelve themed scenes and lock plaza use the locally prepared premium pack, including the dialogue and reaction tiles. Pip is the only custom character. Without the pack, the demo keeps its controls and account badges on an unillustrated background.

Select a non-private image or GIF before filling out a demo login. Opening Photos ends this demo session. Unlock again to use the badge. No protected media library is provided.

## Current state

- Expo SDK 58 and React Native app shell with Expo Router.
- Tiled community with bounded pan/pinch, pathfinding, fictional resident movement, animation, selection, and drag/drop.
- Manifest-based providers, semantic asset registry, category fallbacks, two generated development packs, and an optional local LimeZu pack.
- Skia Atlas rendering with manifest frames, anchors, character layer order, offsets, and map-referenced tile/object textures.
- A 30×48 premium community map and 14×12 furnished shared-home scene, with doorway navigation and a three-frame wall-candle loop when the LimeZu pack is ready.
- An in-memory character studio with an assembled directional idle/walk preview, reduced-motion support, and adult skin, eyes, hair, full-outfit, and selected accessory options. Appearance persistence is not implemented.
- M9 remains partial. Pocket search, summoning, questions and reveals run only against fictional in-memory records. Full M9 depends on M6/M7.
- Real credential persistence remains disabled pending native encrypted-storage and protected-key verification. No protected media storage, family sharing or SSO is implemented.
- A standalone Android evaluation APK has been built, installed, and launched on the authorized test phone. This review's unlocked captures confirmed the neighborhood, Find overlay, and zero results for a one-letter `z` query. The local generated `android/` directory is ignored by Git and evaluation-only; this is not a production Android build, and iOS evaluation builds are unsupported.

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

`placeholder` and synthetic `alternate` contain generated development artwork. When its private local inputs are available, the LimeZu integration prepares a selected 16×16 subset from the supplied Exteriors and Interiors files: 351 semantic definitions. On a fresh checkout without those ignored inputs, automatic preparation disables the optional Premium provider and keeps the development app and tests usable. The animated wall candle is limited to the Premium shared home. The extracted pack versions are unverified. Original purchased files under `Harpoc Assets/` and generated premium images under `assets/generated/premium/` are excluded by `.gitignore`; see the asset integration and current implementation status for local-state details.

To build explicit JavaScript exports:

```sh
npm run export:android:placeholder -- --output-dir .tmp/phase2/export-placeholder
npm run export:android:premium -- --output-dir .tmp/phase2/export-premium
```

`auto` mode chooses the premium pack when the private source directory is available and generates a disabled premium registry otherwise. Premium mode fails when required source files are absent. Direct `npx expo ...` commands bypass npm lifecycle hooks; the standard npm `start`, `android`, `ios`, export, and `test` flows prepare assets automatically. Do not publish selected artwork or a public source archive until the catalog distribution terms are clarified.

The manifest contract and integration limits are documented in [ASSET_MANIFEST_SPEC.md](docs/ASSET_MANIFEST_SPEC.md) and [PREMIUM_ASSET_INTEGRATION.md](docs/PREMIUM_ASSET_INTEGRATION.md). The app-accessible credits list LimeZu and the official Exteriors/Interiors pages.

## Security

The renderer and prototype do not handle credentials. Real credential persistence must remain disabled until native encrypted storage and protected key access are verified. Read [SECURITY_DESIGN.md](docs/SECURITY_DESIGN.md) before implementing vault behavior.
