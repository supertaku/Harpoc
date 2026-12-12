# Asset manifest specification

This document defines the M1 interface for asset packs. It supports original development assets now and future licensed packs without embedding premium file paths or frame coordinates in application features.

## Manifest shape

Every manifest has a schema version, pack identifier, pack version, license and attribution metadata, semantic asset definitions, and fallback mappings. Asset IDs use stable semantic names such as `terrain.grass.default` and `character.body.standard`. The first segment of an asset ID must match its declared category; this lets the registry choose the category fallback for a missing semantic ID.
An optional `characterCombinations` list declares supported body/outfit combinations for the pack.

An asset definition may reference a texture by a pack-relative path and declares its category, native pixel dimensions, optional frame rectangle, anchor, pivot, collision bounds, and supported palettes. A frame is a source rectangle within the texture; when omitted, the full texture is used. An anchor is a point within the selected frame that aligns with a world position; when omitted, the frame's bottom-center point is used. A pivot identifies the transform origin for future rotation; the static preview does not rotate sprites.

Character body definitions may declare `layerOrder`, which controls draw order. Character clothing and hair definitions may declare `layerOffset`, a top-left offset in native pixels relative to the body frame's top-left. A composed part is drawn at that offset and scaled with the body. Character definitions may also declare compatible body types and outfit compatibility constraints.

Texture width and height must be positive and at most 8192 pixels. To limit decode and cache memory, the estimated decoded RGBA data (`width × height × 4`) for one texture must not exceed 16 MiB; the renderer rejects larger manifest textures before image decoding. The world renderer's decoded-image reuse cache is LRU-bounded to 16 entries and an estimated 64 MiB total. The composed appearance preview shares a separate cache with its option thumbnails, capped at 24 entries and an estimated 4 MiB. These byte estimates assume four bytes per pixel and are budgets, not measurements of native GPU allocation. Character combinations list a body asset and outfit assets; each outfit must explicitly include the body's declared `bodyType` in its `compatibleBodyTypes` list. A combination does not declare layers or palettes: layer order and supported palette metadata belong to asset definitions.

```typescript
interface CharacterCombination {
  readonly id: string;
  readonly bodyAssetId: string;
  readonly outfitAssetIds: readonly string[];
}
```

Animations declare direction, ordered frame references, frame duration, and whether they loop. Directional animation sets use the explicit directions `north`, `east`, `south`, and `west`.

## Provider interface

```typescript
interface AssetProvider {
  readonly id: string;
  loadManifest(): Promise<AssetManifest>;
  resolveAsset(id: string): AssetDefinition | undefined;
}
```

The registry resolves semantic IDs through the selected provider. If an ID is missing, it resolves the manifest's fallback for the same category, then the required default fallback. The result reports the requested ID, resolved definition, provider ID, and whether fallback occurred.

## Validation rules

The validator rejects a manifest when:

- schema, pack, license, or attribution metadata is missing;
- an asset ID is duplicated or a semantic ID is malformed;
- an asset ID's first segment does not match its declared category;
- a texture path is absolute or escapes the pack root;
- texture dimensions are zero, negative, or exceed 8192 pixels on either side;
- estimated decoded RGBA data for one texture exceeds 16 MiB;
- a frame extends beyond the declared texture dimensions;
- an animation references an absent asset or declares an invalid duration;
- a layer order repeats or references an absent layer;
- a character layer offset does not contain finite x and y coordinates;
- collision bounds or anchors fall outside the declared frame;
- a character combination references an unknown body or outfit;
- an outfit in a character combination does not support the body's declared type;
- a fallback points to an absent asset or does not match its required category.

Validation returns structured issues with a JSON path, a stable issue code, and a plain-language message. It does not load image files or execute pack code.

The public validation seam is `validateAssetManifest(input: unknown): readonly ValidationIssue[]`. A valid manifest returns an empty issue list; invalid input returns every independently detectable issue without throwing.

```typescript
interface ValidationIssue {
  readonly path: string;
  readonly code: string;
  readonly message: string;
}
```

## Validate the checked-in packs

Run `npm run validate:assets` from the repository root to validate the `placeholder` and `alternate` packs. The command uses `validateAssetManifest` first, then checks that each declared texture path resolves to a regular file under that pack's `assets/<pack-id>/` directory. It rejects symbolic links and paths that escape the pack root. The command is read-only and does not inspect premium asset files.

The command is verified with Node v26.13.0 and uses `--experimental-strip-types` to load the TypeScript validator without another dependency. Node currently prints a non-fatal `MODULE_TYPELESS_PACKAGE_JSON` warning during the import. Compatibility with older Node versions has not been verified.

This check validates manifest metadata and referenced file paths. It does not decode image contents or compare actual image dimensions with the values declared in the manifest.

The local optional `limezu` provider has its own source-aware pipeline and validator. Run `npm run prepare:premium-assets -- --mode=auto` followed by `npm run validate:premium-assets` when the private `Harpoc Assets/` source trees are available. It compares the selected source files, processed output, generated manifest, and recorded hashes. `auto` disables the premium provider when local sources are absent; `--mode=premium` fails clearly if required files are missing. The original source artwork and processed premium PNGs are ignored local inputs/outputs, not checked-in pack content.

## Development packs

`placeholder` is the original built-in development pack. `alternate` is a synthetic pack used to check that features resolve semantic IDs through the provider interface. Neither includes premium artwork. When locally prepared, the optional `limezu` provider exposes the selected Exteriors, Interiors, adult character subset, and one environment sheet through the same semantic contract and static Metro references. It contains 93 semantic definitions backed by 92 unique processed PNGs. The three-frame Premium wall-candle sequence is defined by the engine's `environmentAnimations.ts`; it uses the semantic environment asset ID and is not a user-imported GIF feature. The exact downloaded source versions are unverified, and public distribution of the dynamic character catalog still needs rights-holder clarification; see [PREMIUM_ASSET_INTEGRATION.md](PREMIUM_ASSET_INTEGRATION.md).
