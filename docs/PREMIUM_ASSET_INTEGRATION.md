# Premium asset integration

Status: a selected local LimeZu subset is integrated through the existing semantic asset registry. The private source folders are under `Harpoc Assets/`; original files were left unchanged and the Character Generator installer was not run. The exact local product versions are unverified. This integration is not cleared for public distribution of the dynamic character catalog.

## Integrated selection

The deterministic selection contains 93 semantic definitions backed by 92 distinct processed PNGs: 10 exterior assets, 7 interior assets, 75 adult character assets, and 1 environment animation sheet. It uses the supplied 16×16 Exteriors and Interiors trees, including cropped source-atlas cells. The character subset supports adult body/skin variants, eyes, hairstyles, complete outfit layers, and a constrained accessory set. It does not expose child characters, separate tops/pants/shoes, identity images, or user-supplied GIFs. Adult idle/walk animations are mapped in four directions; a separate three-frame wall-candle loop is available only in the Premium shared-home scene.

Selection metadata lives in `scripts/assets/limezu-selection.json`; generated manifests and images live in the ignored local premium output directory. Application code uses semantic IDs. Source filenames and crop rectangles remain in build-time selection metadata rather than Appearance state. The 48×32 wall-candle PNG is guarded by its exact semantic ID and is drawn as three 16×32 nearest-neighbor frames at 100 ms each. Source/output hashes are recorded by the pipeline report under `.tmp/phase2/`.

## Local workflow

The source directory and processed output must remain private and local:

```text
Harpoc Assets/modernexteriors-win/
Harpoc Assets/moderninteriors-win/
assets/generated/premium/       # ignored generated runtime images
```

Use the maintained scripts from the repository root:

```sh
npm run discover:premium-assets
npm run prepare:premium-assets -- --mode=auto
npm run validate:premium-assets
npm run report:premium-assets
npm run export:android:premium -- --output-dir .tmp/phase2/export-premium
npm run export:android:placeholder -- --output-dir .tmp/phase2/export-placeholder
```

`auto` mode prepares the LimeZu provider when the private source directory is available; with no source it writes a disabled registry so the placeholder app can still start. Explicit `premium` mode fails clearly when a required source directory or file is missing. The npm wrappers for `start`, `android`, `ios`, and both Android exports run preparation automatically. Direct `npx expo ...` calls bypass npm lifecycle hooks, and `npm test` does not prepare assets. On a no-art checkout, run `npm run prepare:premium-assets -- --mode=placeholder` before standalone Jest or direct Metro/Expo commands if a generated ready registry may have been retained.

The build-time pipeline validates selection metadata, crops verified PNG rectangles, hashes source and output bytes, emits a deterministic manifest and static Metro mapping, and records an ignored processing report. `validate:premium-assets` checks the selected manifest, source/output correspondence and hashes, and generated files. `validate:assets` remains the check for the checked-in `placeholder` and `alternate` packs.

## Safeguards and attribution

- Treat source files under `Harpoc Assets/` as immutable. The root `.gitignore` excludes that tree and `/assets/generated/premium/`, but this workspace has no `.git` metadata; tracked-file state cannot be verified.
- Never run `Character Generator 2.0 Setup.exe`, and never bundle its installer, source archives, old ZIPs, authoring files, unused resolution trees, contact sheets, or the complete original sheets.
- Bundle only the selected processed files referenced by the app. Do not expose image export or stand-alone asset-pack downloads. A bundled PNG is still extractable; obfuscation or packaging does not change that.
- The app-accessible Credits screen links LimeZu and the official [Modern Exteriors](https://limezu.itch.io/modernexteriors) and [Modern Interiors](https://limezu.itch.io/moderninteriors) pages. The supplied licenses require credit and prohibit redistribution of the art as an asset or edited asset.
- Obtain rights-holder clarification before public distribution of the dynamic, end-user-selectable character catalog. This document records local integration and is not a legal determination.

## Runtime and verification limits

The provider uses static Metro references and existing renderer/cache seams. The wall candle timer runs only for the exact sheet in the Premium shared home, pauses when the live camera moves it off-screen or AppState becomes inactive, and holds frame zero when reduced motion is enabled. There is no vault-lock signal yet, so lock-based suspension cannot be implemented before M6. A native Android or iOS build, device rendering, pixel-level visual review, performance benchmark, and GPU-memory measurement were not available. Export verification only proves that the JavaScript/Hermes bundle includes the selected files. The exact local source release, full supported character compatibility matrix, and public distribution rights remain unresolved. See [Phase 2 status](phase2/IMPLEMENTATION_STATUS.md), [asset licenses](phase2/ASSET_LICENSES.md), and [known limitations](KNOWN_LIMITATIONS.md).
