# Phase 2 interior asset mapping

Status: seven selected interior definitions, one bounded wall-candle animation, and the reusable `interior.shared-home` scene are integrated. Source files remain unchanged. Local visual checks are under ignored `.tmp/phase2/interior-review/`; device rendering and visual validation remain pending.

## Direction and constraints

Use one small, shared studio home with pale oak flooring, a warm timber wall, a blue bed, compact lounge seating, a potted plant, and a floor lamp. Keep clear space between the front door and the room center. This reads as a furnished home without mixing unrelated interior themes.

Use only the supplied 16×16 Modern Interiors variant. The two Room Builder atlases inspected are RGBA8, non-interlaced PNGs: `Room_Builder_Floors_16x16.png` is 240×640 and `Room_Builder_Walls_16x16.png` is 512×640. The selected floor cell is atlas cell `(4,12)` at `(64,192)`; the wall cell is `(15,15)` at `(240,240)`. Each crop is 16×16. The source PNG headers for both atlases and the selected single sprites reported bit depth 8, color type 6 (RGBA), interlace 0.

The deterministic pipeline crops the two atlas cells through `sourceRect`; neither full atlas is bundled for this room. The selected output contains seven semantic definitions: floor, wall, doorway, bed, lounge seat, plant, and lamp. Keep the source pack immutable and hash every processed source. The source alias below is `interiors`, matching `scripts/assets/limezu-selection.json`.

## Curated runtime candidates

All `sourcePath` values are relative to `Harpoc Assets/moderninteriors-win/`. `dimensions` is the intended generated output size; atlas entries require the listed crop. Furnishing anchors start at the bottom center of each sprite and need scene preview verification. Map collision should be authored as sparse navigation rectangles at furniture footprints rather than copied from full sprite bounds.

| Semantic ID | Source path | Crop | Output alias | Output size | Anchor / use |
| --- | --- | --- | --- | --- | --- |
| `terrain.interior.floor.wood` | `1_Interiors/16x16/Room_Builder_subfiles/Room_Builder_Floors_16x16.png` | `{x:64,y:192,width:16,height:16}` | `interior/floors/light-oak.png` | 16×16 | Repeating walkable floor tile; no anchor. |
| `terrain.interior.wall.walnut` | `1_Interiors/16x16/Room_Builder_subfiles/Room_Builder_Walls_16x16.png` | `{x:240,y:240,width:16,height:16}` | `interior/walls/walnut.png` | 16×16 | Repeating wall fill tile; no anchor. |
| `interior.door.entry.wood` | `1_Interiors/16x16/Theme_Sorter_Singles/26_Condominium_Singles/Condominium_Singles_86.png` | — | `interior/doors/wood-entry.png` | 48×32 | Bottom-center `(24,32)`. Door art only; transition uses an explicit point marker. |
| `furniture.bed.double.blue` | `1_Interiors/16x16/Theme_Sorter_Singles/4_Bedroom_Singles/Bedroom_Singles_221.png` | — | `interior/furniture/bed-double-blue.png` | 32×48 | Bottom-center `(16,48)`; block only its ground footprint. |
| `furniture.seat.lounge.warm` | `1_Interiors/16x16/Theme_Sorter_Singles/2_Living_Room_Singles/Living_Room_Singles_53.png` | — | `interior/furniture/lounge-seat.png` | 32×32 | Bottom-center `(16,32)`; preview the rendered scale before final placement. |
| `furniture.plant.potted` | `1_Interiors/16x16/Theme_Sorter_Singles/2_Living_Room_Singles/Living_Room_Singles_13.png` | — | `interior/furniture/potted-plant.png` | 32×48 | Bottom-center `(16,48)`; block the pot/ground cell only. |
| `furniture.lamp.floor.blue` | `1_Interiors/16x16/Theme_Sorter_Singles/2_Living_Room_Singles/Living_Room_Singles_80.png` | — | `interior/furniture/floor-lamp-blue.png` | 16×48 | Bottom-center `(8,48)`; keep its visual height separate from its one-cell footprint. |

These seven entries use a narrow, cohesive subset. The app uses the matching 16×16 floor/wall crops and five furnishing/door sprites. Do not include the home-design reference PNGs, contact sheets, unused resolution variants, GIFs, archives, or authoring tools. Keep the Character Generator installer unopened. Required LimeZu credit is documented in [ASSET_LICENSES.md](ASSET_LICENSES.md); public distribution of the selectable asset catalog still needs rights-holder clarification.

## Reusable scene geometry

- Map and scene ID: `interior.shared-home`; finite orthogonal Tiled JSON, 14×12 cells at 16×16 (224×192 map pixels).
- Fill the floor layer with `terrain.interior.floor.wood`. Put `terrain.interior.wall.walnut` along the north and side boundaries, leaving a one-cell doorway gap in the south wall. Keep a walkable route from that gap to the open center.
- Place the bed in the northwest corner, lounge seat against the east wall, and the plant and lamp at opposite corners. Use bottom-contact anchors so residents can draw in front of or behind furniture according to the existing object/resident base-Y sorter.
- Add a point object with class `spawn`, name `front-door`, property `spawnId: "front-door"`, and position just inside the south doorway. Add a point object with class `entrance` at the same doorway, with display-safe properties `targetSceneId: "premium-community"` and `targetSpawnId: "north-home-return"`.
- Keep collision rectangles explicit and limited to the bed, seat, and wall footprints. The doorway approach and center must remain walkable. Use the existing map loader's supported point, rectangle, and tile objects only; no external TSX, polygons, or chunked layers.

The map and transition handling are implemented through the existing scene loader, resident simulation, and renderer. Home entry is available only while the prepared LimeZu pack is ready, because the placeholder/alternate packs do not supply these seven furnishings. Entry and return use scene markers and display-safe IDs; scene state remains fictional and in memory. Do not attach the shared home to a real Resident, family identity, account, or credential record.

## Premium wall-candle sequence

The shared-home map has one `environment-animation` rectangle at `(104, 0)` with dimensions 16×32 and semantic animation ID `environment.wall-candle`. The selected `environment.candle.wall.sheet` uses the 48×32 PNG from `3_Animated_objects/16x16/spritesheets/animated_wall_candle.png`; its three 16×32 frames play at 100 ms per frame. The source GIF was used to verify the PNG slices, but the GIF is not packaged and runtime GIF import is not supported.

The renderer draws the exact selected sheet with nearest-neighbor sampling through its bounded texture cache. The sequence runs only in the LimeZu shared home, pauses when the live camera moves it off-screen or the app backgrounds, and resolves to frame zero under reduced motion. A vault-lock pause cannot be implemented while the M6 vault/lock state is absent. These controls have source-level and focused test coverage; actual device playback remains unverified.

## Remaining visual checks

Verify the atlas crop cells and wall/floor seam at the integrated runtime scale, the doorway alignment, resident foot anchors, clear navigation, and object depth order. A native device build is unavailable at this stage, so these candidates do not establish native sampling or performance results.
