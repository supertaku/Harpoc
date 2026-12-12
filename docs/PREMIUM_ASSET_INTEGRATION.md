# Premium asset integration

Status: a selected local LimeZu subset is integrated through the existing semantic asset registry in this prepared checkout. Its private inputs and generated output are ignored by Git; on fresh checkouts without those files, automatic preparation leaves the optional provider disabled. The private source folders are under `Harpoc Assets/`; original files were left unchanged and the Character Generator installer was not run. The exact local product versions are unverified. This integration is not cleared for public distribution of the dynamic character catalog.

## Integrated selection

The deterministic selection contains 93 semantic definitions backed by 92 distinct processed PNGs: 10 exterior assets, 7 interior assets, 75 adult character assets, and 1 environment animation sheet. It uses the supplied 16×16 Exteriors and Interiors trees, including cropped source-atlas cells. The character subset supports adult body/skin variants, eyes, hairstyles, complete outfit layers, and a constrained accessory set. It does not expose child characters, separate tops/pants/shoes, identity images, or user-supplied GIFs. Adult idle/walk animations are mapped in four directions; a separate three-frame wall-candle loop is available only in the Premium shared-home scene.

Selection metadata lives in `scripts/assets/limezu-selection.json`; the generated manifest is at `assets/manifests/limezu.json`, and processed images live in the ignored `assets/generated/premium/` directory. Application code uses semantic IDs. Source filenames and crop rectangles remain in build-time selection metadata rather than Appearance state. The 48×32 wall-candle PNG is guarded by its exact semantic ID and is drawn as three 16×32 nearest-neighbor frames at 100 ms each. Source/output hashes are recorded by the pipeline report under `.tmp/phase2/`.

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

`auto` mode prepares the LimeZu provider when the private source directory is available; with no source it writes a disabled registry so the placeholder app and tests remain usable. When an already-valid selected pack is prepared, auto mode validates and leaves its generated files untouched. Explicit `premium` mode fails clearly when a required source directory or file is missing. The npm wrappers for `start`, `android`, `ios`, both Android exports, and `test` run preparation automatically. Direct `npx expo ...` calls bypass npm lifecycle hooks; for those commands, run the matching preparation script first if a generated registry may be stale.

The build-time pipeline validates selection metadata, crops verified PNG rectangles, hashes source and output bytes, emits a deterministic manifest and static Metro mapping, and records an ignored processing report. `validate:premium-assets` checks the selected manifest, source/output correspondence and hashes, and generated files. `validate:assets` remains the check for the checked-in `placeholder` and `alternate` packs.

## Safeguards and attribution

- Treat source files under `Harpoc Assets/` as immutable. The root `.gitignore` excludes that tree and `/assets/generated/premium/`; the current checkout has Git metadata, and these local inputs and outputs are excluded from tracked application changes.
- Never run `Character Generator 2.0 Setup.exe`, and never bundle its installer, source archives, old ZIPs, authoring files, unused resolution trees, contact sheets, or the complete original sheets.
- Bundle only the selected processed files referenced by the app. Do not expose image export or stand-alone asset-pack downloads. A bundled PNG is still extractable; obfuscation or packaging does not change that.
- The app-accessible Credits screen links LimeZu and the official [Modern Exteriors](https://limezu.itch.io/modernexteriors) and [Modern Interiors](https://limezu.itch.io/moderninteriors) pages. The supplied licenses require credit and prohibit redistribution of the art as an asset or edited asset.
- Obtain rights-holder clarification before public distribution of the dynamic, end-user-selectable character catalog. This document records local integration and is not a legal determination.

## Runtime and verification limits

The provider uses static Metro references and existing renderer/cache seams. The wall candle timer runs only for the exact sheet in the Premium shared home, pauses when the live camera moves it off-screen or AppState becomes inactive, and holds frame zero when reduced motion is enabled. There is no vault-lock signal yet, so lock-based suspension cannot be implemented before M6. The isolated Android evaluation APK has been built and launched on the authorized phone; after unlocking the phone, this review captured the neighborhood, Find overlay, and a no-match one-letter query. Production Android configuration, iOS evaluation, pixel-level review beyond those screens, performance benchmarking, and GPU-memory measurement remain unverified. The exact local source release, full supported character compatibility matrix, and public distribution rights remain unresolved. See [Phase 3 status](phase3/IMPLEMENTATION_STATUS.md), [Phase 2 status](phase2/IMPLEMENTATION_STATUS.md), [asset licenses](phase2/ASSET_LICENSES.md), and [known limitations](KNOWN_LIMITATIONS.md).
