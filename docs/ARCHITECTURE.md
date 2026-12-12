# Architecture

Status: visual prototype foundation and M1–M5 slices are implemented, with a fictional-only M9 search/summoning demo. The vault, credential persistence, and authorized account features described by the Master Implementation Plan are not implemented.

## Runtime today

The app uses Expo SDK `~58.1.2`, React Native `0.88.2`, React `19.3.0`, Expo Router `~58.0.35`, React Native Skia `2.14.0`, Gesture Handler `~3.3.0`, Reanimated `4.7.1`, and TypeScript `~6.0.3`. See `package.json` and `app.json` for the complete versions and native configuration.

The Expo Router screen in `app/index.tsx` loads a checked-in Tiled community map, selects the `placeholder` or `alternate` built-in provider, and selects the optional local LimeZu provider when its private assets are prepared. Skia composes the scene; Gesture Handler and Reanimated provide camera pan and pinch. Fictional residents move through the simulation and can be selected or dragged. A search overlay matches only their in-memory display labels and requests that an existing resident move to an available plaza tile. The app has no authorized vault account data.

## Asset flow

1. A built-in provider supplies a JSON manifest from `assets/manifests/`.
2. The manifest validator checks pack metadata, semantic IDs, texture paths and dimensions, frames, anchors, layer metadata, animation references, combinations, and fallbacks.
3. The registry resolves semantic IDs through the selected provider, using category fallback and then the default fallback.
4. `src/assets/textureSources.ts` maps each pack and semantic ID to a static Metro `require()` source. The renderer resolves fixed resident assets and unique tile/object assets referenced by the active map. Active map and appearance images are retained while in use; a decoded-image reuse cache remains capped at 16 entries and an estimated 64 MiB.
5. Skia Atlas draws textures and tiles. `src/assets/rendering/placement.ts` applies frames, anchors, character layer ordering, and `layerOffset` values in native texture coordinates.

The validator caps each texture at 8192 pixels per side and an estimated 16 MiB decoded RGBA. These estimates are not measurements of native GPU memory. Manifest and provider details are specified in [ASSET_MANIFEST_SPEC.md](ASSET_MANIFEST_SPEC.md).

The two packs share semantic IDs and include generated development PNGs and customization variants. The scene composes resident layers and plays manifest-backed directional idle/walk animation. Manifest palette metadata is recorded but palette recoloring is not implemented. The development map references its own tile and object assets through the same registry/provider boundary. This is placeholder content, not a production community environment.

## Intended boundaries

The plan defines separate presentation, world engine, asset engine, application service, security core, and persistence responsibilities. The current code implements only the app shell, an asset subsystem, and its preview renderer. There is no complete world engine, application service layer, vault, database schema, or repository implementation.

When those modules are added, the world renderer and simulation should receive display-safe resident identifiers, appearances, and positions only. Credentials, vault keys, and other secrets must stay in the security core and protected persistence boundary. The current prototype contains no credentials or vault state; its search and summon commands carry only fictional Resident IDs, request IDs, and positions.

## Platform and security state

The Phase 3 evaluation profile has produced an isolated Android APK and authorized-phone UI captures, as recorded in [Phase 3 implementation status](phase3/IMPLEMENTATION_STATUS.md). The local generated `android/` directory is ignored by Git and identifies as evaluation-only; default Android builds fail closed, and there is no evaluation iOS profile. This evidence does not verify production-native configuration or security. Expo SQLite is configured with `useSQLCipher: true` in `app.json`, and SecureStore and Local Authentication packages are installed, but configuration and installed packages do not prove SQLCipher is present in a native binary or that key access is protected. Real credential writes must remain disabled until those checks pass; see [SECURITY_DESIGN.md](SECURITY_DESIGN.md) and [ADR 0001](adr/0001-fail-closed-vault-feasibility.md).

## Planned persistence boundary

The master plan calls for versioned encrypted storage, repositories, transactions, migrations, and encrypted backup/recovery. None exists yet. The planned logical entities and their proposed purposes are recorded as future scope in [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md); that document does not define an implemented schema.
