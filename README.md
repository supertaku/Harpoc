# Harpoc

Harpoc is an offline-first password manager concept that presents service accounts as customizable residents in a pixel-art community. The current repository is a visual prototype with a fictional, in-memory search and summoning demo. It does not store credentials and is not ready for production use.

## Current state

- Expo SDK 58 and React Native app shell with Expo Router.
- Tiled community with bounded pan/pinch, pathfinding, fictional resident movement, animation, selection, and drag/drop.
- Manifest-based providers, semantic asset registry, category fallbacks, two generated development packs, and an optional local LimeZu pack.
- Skia Atlas rendering with manifest frames, anchors, character layer order, offsets, and map-referenced tile/object textures.
- A 30×48 premium community map and 14×12 furnished shared-home scene, with doorway navigation and a three-frame wall-candle loop when the LimeZu pack is ready.
- An in-memory character studio with an assembled directional idle/walk preview, reduced-motion support, and adult skin, eyes, hair, full-outfit, and selected accessory options. Appearance persistence is not implemented.
- M9 is partial: the demo searches fictional residents by display-safe labels and summons an existing resident to a map-derived plaza tile. It does not search authorized vault account metadata, open accounts, or retrieve credentials. Full M9 depends on M6/M7.
- No vault, account or credential management, database schema, private image/GIF import, or family/SSO features. Real credential persistence remains disabled pending native encrypted-storage and protected-key verification.
- No native Android/iOS build or device runtime has been verified; the Android JavaScript/Hermes bundle is not an APK.

See [implementation status](docs/IMPLEMENTATION_STATUS.md), the [Phase 2 status](docs/phase2/IMPLEMENTATION_STATUS.md), [test report](docs/TEST_REPORT.md), [architecture](docs/ARCHITECTURE.md), and [known limitations](docs/KNOWN_LIMITATIONS.md).

## Development

Dependencies are installed in this workspace. Use these project scripts:

```sh
npm start
npm run typecheck
npm test
npm run validate:assets
```

When the private LimeZu sources are present and Premium mode has been prepared, also run `npm run validate:premium-assets`.

`npm run android` and `npm run ios` require the corresponding native toolchains. The inspected environment did not have Android SDK/Java or iOS build tools. An Android JavaScript/Hermes bundle was exported, but no APK or device runtime was produced.

## Asset development

`placeholder` and synthetic `alternate` contain generated development artwork. The local LimeZu integration uses a selected 16×16 subset from the supplied Exteriors and Interiors files: 93 semantic definitions backed by 92 unique processed PNGs. The animated wall candle is limited to the Premium shared home. The extracted pack versions are unverified. Original purchased files under `Harpoc Assets/` and generated premium images under `assets/generated/premium/` are excluded by `.gitignore`; this workspace has no Git metadata, so tracked-file state has not been verified.

`npm start`, `npm run android`, `npm run ios`, and the Android export scripts prepare assets through npm lifecycle hooks. To build explicit variants:

```sh
npm run export:android:placeholder -- --output-dir .tmp/phase2/export-placeholder
npm run export:android:premium -- --output-dir .tmp/phase2/export-premium
```

`auto` mode chooses the premium pack when the private source directory is available and generates a disabled premium registry otherwise. Premium mode fails when required source files are absent. Direct `npx expo ...` commands bypass npm lifecycle hooks; `npm test` does not prepare assets. For a no-art checkout, run `npm run prepare:premium-assets -- --mode=placeholder` before standalone Jest or direct Expo/Metro commands if a previous generated premium registry may remain. Do not publish selected artwork or a public source archive until the catalog distribution terms are clarified.

The manifest contract and integration limits are documented in [ASSET_MANIFEST_SPEC.md](docs/ASSET_MANIFEST_SPEC.md) and [PREMIUM_ASSET_INTEGRATION.md](docs/PREMIUM_ASSET_INTEGRATION.md). The app-accessible credits list LimeZu and the official Exteriors/Interiors pages.

## Security

The renderer and prototype do not handle credentials. Real credential persistence must remain disabled until native encrypted storage and protected key access are verified. Read [SECURITY_DESIGN.md](docs/SECURITY_DESIGN.md) before implementing vault behavior.
