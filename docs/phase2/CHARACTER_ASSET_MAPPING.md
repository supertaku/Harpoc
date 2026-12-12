# Character asset mapping

Status: a selected adult-only LimeZu catalog is integrated through the runtime provider. Native visual validation, exact local source version, child compatibility, and public catalog distribution rights remain unresolved.

Reviewed: 2026-12-12. This inventory is based on files in `Harpoc Assets/moderninteriors-win/2_Characters/Character_Generator/`, its included `CHARACTER_GENERATOR.txt` and `Spritesheet_animations_GUIDE.png`, and the Modern Exteriors character add-on directory. Original files were not modified. The Character Generator installer was not opened or executed. Local previews used for inspection are under ignored `.tmp/phase2/character-review/` and are not part of this document.

## Catalog present in the source

Modern Interiors supplies `16x16`, `32x32`, and `48x48` variants for the adult component categories. The three sizes have matching file counts. The `16x16` adult source sheet dimensions are shown below; the frame is taller than one world tile.

| Category | PNGs per resolution | Observed contents |
| --- | ---: | --- |
| `Bodies` | 9 | `Body_01`–`Body_09`; nine base/skin variants. No separate body-shape catalog was found in this folder. |
| `Eyes` | 7 | `Eyes_01`–`Eyes_07`. |
| `Hairstyles` | 200 | 29 style IDs. Styles 01–26 have 7 numbered variants each; styles 27–29 have 6 each. The files do not supply named palette metadata. |
| `Outfits` | 132 | 33 outfit style IDs with 3–10 numbered variants per style. These are complete outfit layers, not separately supplied tops, pants, or footwear. |
| `Accessories` | 84 | 19 named groups, including ladybug/bee, backpack, several hats, brain/bolt, mustache/beard, gloves, glasses/monocle, mask, chef hat, and party cone. |
| `0_Premade_Characters` | 20 | Premade character sheets; not a modular category mapping. |
| `Books` | 6 | Held-item sheets. |
| `Smartphones` | 5 | Held-item sheets. |

The adult 16-pixel sheets for eyes, hair, outfits, and accessories are 896×656 pixels. `Body_01` is 927×656; the extra 31 pixels on the right are outside the shared 896-pixel content width and must not be assumed to be a character frame. Sampled 32- and 48-pixel variants have exactly 2× and 3× canvas dimensions, but pixel comparisons show some differences from a strict nearest-neighbor upscale, especially in eyes, hair, and outfits. Resolution choice needs a visual runtime comparison; the variants should not be collapsed as identical by hash or filename alone.

The child folders contain 4 body sheets, 6 eye sheets, 30 hairstyle sheets, and 7 outfit sheets per size. At 16 pixels, a sampled child body and hairstyle are 384×128; sampled eye and outfit sheets are 384×96. The included guide documents the adult sheet, not this smaller child layout. The readme explicitly says `Outfit_kid_6_pajama_frog` and `Outfit_kid_7_pajama_tiger` do not require a hairstyle. Child parts need their own verified frame and compatibility mapping; the adult frame table below must not be applied to them by assumption.

Modern Exteriors also contains 13 separate 16-pixel character add-on PNGs (Postman, Scout, Skeleton, Swimmers, and Zombie variants). They are not part of the Modern Interiors generator sheet set and have not been mapped to the adult animation grid.

## Verified adult frame grid

The adult component sheets and visual guide share a 16-pixel horizontal cell step and a 32-pixel vertical row step. The 16-pixel guide is a scaled reference of the component layout. The first four cells on row `y = 0` show the four static facing poses. The guide labels the next two rows `idle` and `walk`:

| Sequence | Row origin | Frames | Per-facing group |
| --- | ---: | ---: | --- |
| Static facing samples | `y = 0` | 4 | `x = 0, 16, 32, 48` |
| Idle | `y = 32` | 24 | 6 frames per facing, in groups starting at `x = 0, 96, 192, 288` |
| Walk | `y = 64` | 24 | 6 frames per facing, in groups starting at `x = 0, 96, 192, 288` |

For the two mapped animation rows, each frame rectangle is 16×32 pixels. In each facing group the frame origins are 16 pixels apart. The rendered sample shows group order as right-facing profile, rear, left-facing profile, and front-facing; the art guide does not label these with compass directions. The local runtime mapping assigns these to east, north, west, and south respectively. The preview offers Front=south, Right side=east, Rear=north, and Left side=west. This is an implementation mapping, not native-device visual confirmation. The eye layer is empty in the rear-facing group, consistent with the visual guide.

The body and sampled hair/outfit/eye sheets align when the same 16×32 crop is composited at the same cell origin. A local four-pose overlay was checked. This supports a shared crop grid for the adult idle/walk rows, but does not prove every hairstyle, hat, or accessory fits without clipping. Keep selected-frame previews in ignored local working files.

### Not supplied as metadata

- No animation frame durations, playback rate, direction enum, pivot, foot anchor, hit bounds, or per-item compatibility matrix was found in the character source documentation.
- The other labeled actions in the guide (for example, sitting, phone, lifting, throwing, and combat poses) are visible source material, but their complete runtime rows and use are not mapped here. Do not map them to resident dragging or interaction by name alone.
- The adult sheet includes sample rows and labels outside the initial idle/walk rows. Do not bundle the full reference sheets as runtime textures. The preparation pipeline should crop verified frames and exclude labels, sample art, unused actions, and transparent area.
- A bottom-center anchor at `(8, 32)` is a reasonable starting hypothesis for the verified adult cell, not source-authored metadata; validate feet alignment across all four directions and frames before adopting it.

## Layer order and supported clothing

The included `CHARACTER_GENERATOR.txt` specifies this composition order:

1. Body
2. Eyes
3. Outfit
4. Hairstyle
5. Accessory

This is a useful starting order for the native compositor. It does not define separate front-hair/back-hair, multiple accessory slots, or per-accessory depth. Validate every accessory group before allowing it to stack; a backpack and a hat do not necessarily belong at the same depth.

No standalone top, pants, shoe, or slipper categories were found in the inspected character generator folders. Since the supplied `Outfits` are whole outfit layers, do not crop them into independent clothing parts or advertise independent top/pants/footwear customization. An initial premium catalog can honestly offer body/skin variants, eyes, hairstyles/color variants, full outfit presets, and a constrained set of compatible optional accessories. Children should remain unavailable until their shorter layout and compatibility have been verified.

## Runtime mapping and current support

The deterministic selection prepares 75 adult character definitions from the verified 16×32 cell grid and emits unique cropped images for Metro. The provider maps body/skin, eyes, hair, complete outfit, and selected accessory semantics through the existing `Appearance` contract. Full outfits remain one layer; no separate top, pants, or footwear controls are exposed. Child parts and the Exteriors character add-ons are not included. Idle uses a configured 700 ms frame interval and walk 120 ms; these are Harpoc playback settings, not durations supplied by the source guide.

The editor previews the current draft using the same appearance and animation resolver as the renderer, exposes supported directions and idle/walk selectors, and retains confirmed choices only in app memory per fictional Resident. It shares a 24-entry/4 MiB estimated decoded-image cache between preview and option thumbnails. Reduced-motion freezes the preview at frame zero, and the app pauses its timer when backgrounded. These source-level behaviors have not been checked on a device.

## Integration guidance

- Give every supported option a stable semantic ID; keep source filenames and crop coordinates in build-time catalog metadata, never in `Appearance` persistence.
- Select one runtime resolution after visual comparison with the 16-pixel world grid. Do not ship all three sizes by default.
- Crop idle and walk only first. Choose frame duration to match the existing simulation speed through visual validation; no duration is licensed by the static sheet itself.
- Keep full outfit presets as one composition layer. Preserve existing placeholder part behavior through an explicit provider/catalog path rather than pretending complete outfits are separable.
- Add compatibility rules for each item before enabling selection. Unsupported combinations should resolve to a safe default and remain hidden from the studio.
