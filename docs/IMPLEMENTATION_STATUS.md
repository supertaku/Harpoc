# Implementation status

The attached Master Implementation Plan is the scope source. This file records implementation and verification evidence only. Harpoc is an Expo prototype, not a working password manager and not ready for production.

The separately tracked Phase 2 plan has **5/20 milestones complete** under its acceptance criteria. The detailed P2-M0–M19 table, partial feature scope, and release gates are in [Phase 2 implementation status](phase2/IMPLEMENTATION_STATUS.md); estimates and unmeasured performance work are in [the Phase 2 performance report](phase2/PERFORMANCE_REPORT.md).

## Current implementation

- The app uses Expo SDK `~58.1.2`, React Native `0.88.2`, React `19.3.0`, TypeScript `~6.0.3`, Expo Router `~58.0.35`, and React Native Skia `2.14.0`. See `package.json` for the complete dependency list.
- M0 provides the Expo Router shell, strict TypeScript configuration, Skia, Reanimated, and Gesture Handler integration. Android JavaScript/Hermes exports pass; no native Android or iOS build or device launch has been verified.
- M1 provides validated manifest-backed providers, semantic resolution and category fallbacks, generated `placeholder` and synthetic `alternate` packs, and an optional local LimeZu provider with static Metro texture mappings. The selected local subset contains 93 definitions backed by 92 unique processed PNGs. The built-in packs retain generated customization variants.
- M2 loads Tiled scenes through the existing map loader and renderer. Alongside the development map, Phase 2 adds a 30×48 Premium community and a 14×12 furnished shared home with controlled entrances, scene-specific spawn points, resident re-seeding, and cross-scene focus/summon handling. Native rendering and gestures remain unverified.
- M3 provides a navigation grid and A* pathfinding, deterministic resident simulation, fictional residents seeded at walkable spawn-adjacent tiles, bounded animation-frame work, background pause/resume, and position publication capped at 30 Hz.
- M4 provides deterministic directional animation selection and synchronized layered playback, manifest-derived hit bounds, resident selection, activated drag/drop with walkable-tile snapping and invalid-drop recovery, sticky pinch ownership, and accessible resident shortcuts with display-safe labels. P2-M15 adds one exact-sheet-guarded three-frame wall-candle loop in the Premium home; it pauses off-screen and when AppState is inactive, and reduced motion holds frame zero. Gesture arbitration and screen-reader behavior have not been exercised on a device.
- M5-A provides a display-only `Appearance` contract and pure manifest-backed resolver with compatible fallbacks. M5-B adds generated customization options to both development packs and an adult-only LimeZu studio with an assembled four-direction idle/walk preview. Confirmed appearances remain in app memory per fictional Resident. The preview cache is bounded, animation pauses in the background, and reduced motion freezes frame zero; no appearance persistence or device validation is implemented.
- M2-D loads unique tile and tile-object textures referenced by the active Tiled map, resolves provider fallbacks under the original map asset IDs, deduplicates shared texture paths, and retains active images separately from the bounded reuse cache.
- M5-C retains currently active Appearance texture images separately from the bounded reuse cache and prunes them when the active appearance catalog changes.
- M9 provides a partial fictional-only demo: search ranks the existing in-memory Residents by display-safe service/account labels, selects an available tile in the map-defined Central plaza, and requests atomic relocation of the existing Resident. Acknowledgement state prevents replay after remount, defers focus until the viewport is ready, and rejects a late drag command while summoning is pending. It does not search authorized vault account metadata, open an Account, retrieve a Credential, or complete M9; those behaviors remain gated on M6/M7.
- M15-A adds `npm run validate:assets` for the checked-in development packs. P2 adds `npm run validate:premium-assets` and the deterministic private-source preparation pipeline; these validate metadata, declared files, and selected source/output hashes but do not decode image content or verify device rendering.
- The LimeZu subset includes 10 exterior definitions, 7 interior definitions, 75 adult character definitions, and 1 environmental animation sheet. Its source release versions are unverified. The three-frame wall candle uses a 48×32 PNG in the Premium shared home; it is not general GIF support. Public distribution of the dynamic character catalog needs rights-holder clarification.
- Only fictional in-memory resident data is used. No account or credential CRUD, vault, authentication flow, database schema/repository, family/SSO management, identity-image/GIF import, or encrypted backup is implemented.
- Real credential persistence remains disabled. SQLCipher is configured in `app.json`, but its presence in a native binary and protected key access have not been verified. No credentials, vault, or persistence repositories are implemented.
- The original LimeZu source and generated Premium images are local and excluded by `.gitignore`. The workspace has no `.git` metadata, so tracked-file state cannot be verified. Built-in `placeholder` and `alternate` packs still use original generated development art.

## Milestones

| Milestone | Status | Evidence or remaining work |
| --- | --- | --- |
| M0 Foundation and technical validation | IN_PROGRESS | Expo shell, Router, Skia, Reanimated, Gesture Handler, strict TypeScript, and Android Hermes export are present. Native builds, device launch, and native security compatibility remain unverified. |
| M1 Asset abstraction and development assets | PARTIAL | Providers, manifests, validator, generated packs and customization variants, texture mappings, rendering metadata, animation catalogs, local LimeZu subset and bounded caches exist. Source-version confirmation, public distribution clearance, and native rendering remain. |
| M2 Community map and world rendering | PARTIAL | Tiled JSON loading, map-referenced tile/object texture loading, Premium community and shared-home scenes, Skia composition, culling, depth/foreground ordering, camera controls, focus, and position-only resident projection exist. Native rendering/gesture validation remains. |
| M3 Resident simulation | PARTIAL | Navigation grid, A*, deterministic movement/idle behavior, fictional spawn seeding, bounded scheduling, and lifecycle pause/resume exist. Device frame pacing and large-vault performance are unmeasured. |
| M4 Animation and resident interaction | PARTIAL | Directional idle/walk playback, layered frame synchronization, the Premium-home wall-candle loop, selection, drag/drop, invalid recovery, pinch ownership, and accessible shortcuts exist. More environmental/interaction animations and native validation remain. |
| M5 Character customization | PARTIAL | Generated options in both development packs, a manifest-driven editor and assembled directional preview, and per-Resident in-memory confirmed appearances are implemented. Persistence and device accessibility/visual validation remain unavailable. |
| M6 Encrypted vault and authentication | BLOCKED | Keep real credential writes disabled until native encrypted storage and protected key access are verified. No vault or authentication flow is implemented. |
| M7 Credential management and dialogue | NOT_STARTED | No account or credential feature is implemented. Any future prototype data must be fictional and in memory until the M6 gate passes. |
| M8 Custom identity images and GIFs | NOT_STARTED | Import, validation, protected media storage, and identity-image rendering are absent. |
| M9 Search and resident summoning | PARTIAL | Fictional in-memory display-label search and atomic relocation of an existing Resident to an available Central plaza tile are implemented. Authorized vault-account search, account opening, credential retrieval, and remaining M9 acceptance criteria are absent and gated on M6/M7. |
| M10 Families and authentication relationships | NOT_STARTED | Family, email-identity, and SSO relationship features are absent. |
| M11 Database, migrations, and reliability | BLOCKED | No database schema, repository, or migrations exist. Work depends on the native vault security gate. |
| M12 Encrypted backup and recovery | BLOCKED | No backup or recovery implementation exists. Work depends on a verified vault key lifecycle. |
| M13 UI/UX and accessibility | PARTIAL | Resident focus shortcuts, selected-state labels, reduced-motion behavior, scene navigation, and map interaction are present. Account journeys, accessible list/search retrieval, and broader accessibility validation remain. |
| M14 Performance and resource management | PARTIAL | Viewport culling, Atlas rendering, bounded texture caching, capped simulation/pathfinding work, and off-screen animation suspension are present. Cache figures are estimates; device benchmarks are unavailable. |
| M15 Asset readiness and integration tooling | PARTIAL | Versioned manifests, providers, composition, Tiled loading, map-referenced textures, animation definitions, fallbacks, local asset preparation and validation, and a Premium-home ambient loop exist. Source-version confirmation, public distribution clearance, and native visual/performance validation remain. |

## Verification evidence

See [TEST_REPORT.md](TEST_REPORT.md) for issue-scoped test counts, the latest full Jest run, typecheck/export results, and their limits. Focused test counts overlap and must not be added to the full run. After P2-M15, 35 Jest suites passed with 248 tests and one skipped; typecheck and both asset validators passed. Placeholder export: 2,015 modules/86 assets, 4,739,355 total bytes, with a 4,702,689-byte Hermes bundle. Premium export: 2,107 modules/178 assets, 5,048,548 total bytes, with a 4,801,875-byte Hermes bundle. These are JavaScript/Hermes exports, not APKs.

## Environment and delivery limits

- The initial workspace had no app implementation or Git repository. It now contains the prototype; `.git` is still absent.
- The standard sandbox could not reach `registry.npmjs.org`; dependency installation used the managed elevated path.
- Android SDK, Java, ADB, EAS CLI, and iOS build tools were not available in the inspected environment.
- `npm audit` reported three moderate advisories through `expo -> @expo/fingerprint -> minimatch@10.2.6`. The suggested Expo SDK 52 downgrade is incompatible with the selected SDK; no safe compatible update has been verified.
- Public distribution still needs rights-holder clarification for the dynamic LimeZu character catalog, and dependency/license-notice review remains. Supplied licenses require attribution and restrict redistribution of the art as an asset.
- The implementation parent runtime was GPT-6, while the plan specifies GPT-6 Luna. Do not report the requested parent-model allocation as satisfied. The final independent review by GPT-6.2 Sol High found no open high-priority local-use code findings after M15; this does not establish native readiness or production readiness.

Do not report native security verification, a device benchmark, an APK, or production readiness until the corresponding checks have run.
