# Phase 2 visual direction

Status: the selected 16×16 exterior subset is integrated into `premium-community`, a 30×48-tile scene. The visual direction below describes that implementation and its constraints; native-device balance, sampling, and accessibility review remain pending.

## Direction

Build a calm, contemporary walkable neighborhood from a narrow Modern Exteriors subset: muted asphalt and cream sidewalks, readable crosswalks, quiet green lawn, a few brick or modern facades, and small clusters of leafy trees, benches, and planters. Let the community map carry the visual detail; keep the HUD small and preserve the app's readable system typography.

Avoid mixing the full theme sheets. They include beach, military, train, rural, and other settings that would weaken the neighborhood's identity. In particular, use only individual park/garden plants or a fountain from the Garden theme; avoid its larger ornate buildings when using the contemporary city set. Do not add traffic simulation.

## Canonical resolution

Start with the supplied 16×16 variant. It matches the current Tiled world grid (`tilewidth`/`tileheight` 16) and has the smallest decoded textures. The inspected City Terrains sheet is 944×1,648 pixels (about 5.9 MiB decoded RGBA) at 16×16, 1,888×3,296 (about 23.7 MiB) at 32×32, and 2,832×4,944 (about 53.4 MiB) at 48×48. The variants have the same road, sidewalk, roundabout, and bus-stop composition; the larger versions do not add apparent scene detail that justifies their higher decoded cost. The 48×48 version also exceeds the existing manifest's 16 MiB decoded-texture limit for a single texture; the 32×32 version exceeds that limit as well.

The supplied 16×16 City Props sheet is 512×3,584 (7 MiB decoded RGBA); its 32×32 variant is 1,024×7,168 (28 MiB), and its 48×48 variant is 1,536×10,752 (63 MiB, and 10,752 pixels exceeds the current 8,192-pixel dimension limit). Props taller or wider than one tile retain their independent pixel dimensions; for example, the supplied tree is 32×48, the bench is 32×32, and the street lamp is 32×64.

Use nearest-neighbor sampling and integer-scaled pixel-art rendering. Do not resize higher-resolution sheets down at runtime. This recommendation is based on source-sheet comparison and the current texture limits; verify the selected content and crispness in a native device build when one is available.

## Source candidates

Paths below are relative to the immutable `Harpoc Assets/` source directory. Source previews were copied without modification to ignored `.tmp/phase2/exterior-review/` for local visual comparison; no artwork is embedded in this document.

| Purpose | Source and observed size | Direction |
| --- | --- | --- |
| Base grass and terrain edges | `modernexteriors-win/Modern_Exteriors_16x16/ME_Theme_Sorter_16x16/1_Terrains_and_Fences_16x16.png` — 512×1,184; nominal cells 16×16. Individual grass piece: `modernexteriors-win/Modern_Exteriors_16x16/ME_Theme_Sorter_16x16/1_Terrains_and_Fences_Singles_16x16/ME_Singles_Terrains_and_Fences_16x16_Grass_1_1.png` — 16×16. | Use a restrained grass fill with sparse edge/detail variation. Do not fill the world with a single empty grass field. |
| Asphalt, sidewalk, crosswalk, and plaza paving | `modernexteriors-win/Modern_Exteriors_16x16/ME_Theme_Sorter_16x16/2_City_Terrains_16x16.png` — 944×1,648; nominal cells 16×16. Singles: `modernexteriors-win/Modern_Exteriors_16x16/ME_Theme_Sorter_16x16/2_City_Terrains_Singles_16x16/ME_Singles_City_Terrains_16x16_Asphalt_1_Variation_1.png` and `modernexteriors-win/Modern_Exteriors_16x16/ME_Theme_Sorter_16x16/2_City_Terrains_Singles_16x16/ME_Singles_City_Terrains_16x16_Sidewalk_1_1.png` — both 16×16. | Use the city-terrain group for a compact street loop and connected pedestrian routes. Keep most of the central plaza free of cars and parking marks. |
| Trees, benches, fountains, and lamps | Sheet: `modernexteriors-win/Modern_Exteriors_16x16/ME_Theme_Sorter_16x16/3_City_Props_16x16.png` — 512×3,584. Singles: `modernexteriors-win/Modern_Exteriors_16x16/ME_Theme_Sorter_16x16/3_City_Props_Singles_16x16/ME_Singles_City_Props_16x16_Tree_1.png` (32×48), `modernexteriors-win/Modern_Exteriors_16x16/ME_Theme_Sorter_16x16/3_City_Props_Singles_16x16/ME_Singles_City_Props_16x16_Bench_1.png` (32×32), `modernexteriors-win/Modern_Exteriors_16x16/ME_Theme_Sorter_16x16/3_City_Props_Singles_16x16/ME_Singles_City_Props_16x16_Fountain_1.png` (32×48), and `modernexteriors-win/Modern_Exteriors_16x16/ME_Theme_Sorter_16x16/3_City_Props_Singles_16x16/ME_Singles_City_Props_16x16_Street_Lamp_1.png` (32×64). | Select a few visually compatible tree/bench variants. Use the static small fountain as a plaza landmark; defer animated variants until the renderer has verified frame and pause metadata. |
| Residential facades | `modernexteriors-win/Modern_Exteriors_16x16/Modern_Exteriors_Complete_Singles_16x16/24_Additional_Houses_One_Story_House_16x16.png` — 256×224 (16×14 logical tiles); `modernexteriors-win/Modern_Exteriors_16x16/Modern_Exteriors_Complete_Singles_16x16/24_Additional_Houses_Modern_House_16x16.png` — 368×224 (23×14 tiles). | Prefer the one-story and modern facades for the residential zone. Their larger footprints need deliberate lots, door access, and collision rectangles. Use only a few buildings. |
| Entrance visual | `modernexteriors-win/Modern_Exteriors_16x16/Modern_Exteriors_Complete_Singles_16x16/24_Additional_Houses_Modern_House_Door_Open_16x16.png` — 48×48. | Treat as a possible matching open-door variant, not an overlay for an unrelated house. Define one explicit doorway point/rectangle and a separate walkable approach. |
| Garden accents | `modernexteriors-win/Modern_Exteriors_16x16/ME_Theme_Sorter_16x16/17_Garden_16x16.png` — 512×3,136. | Use individual greenery or fountain art only where it matches the city palette; skip the ornate building and fence-heavy combinations. |

The 16×16 Modern Exteriors pack also provides `.gif` and sprite-sheet animation versions. The implemented P2-M15 loop is a separate verified Modern Interiors wall candle in the Premium shared home. Exteriors fountain, plants, lights, and other outdoor objects remain static; add no other animated variant until its frame metadata and lifecycle behavior are verified. Keep static fallbacks available.

## Implemented map composition

The implemented `premium-community` scene is 30×48 tiles (480×768 map pixels). Phase 1 uses initial zoom 4; at illustrative 360×800 to 430×932 layout sizes this map spans approximately 4.5–5.3 viewports across and 3.3–3.8 vertically. This remains a geometry estimate, not a device benchmark.

Arrange the map with:

1. A central pedestrian plaza with the fountain near its visual center and several unoccupied walkable cells around it for summoning.
2. A simple outer street/sidewalk loop with crosswalks at the park and residential entrances.
3. Two or three housing lots with direct sidewalk approaches; keep entrances on walkable sides.
4. A small park pocket with trees at the perimeter, one or two benches on clear paving, and a modest planting bed.
5. Uncluttered through-routes connecting every spawn, house entrance, plaza, and park area.

Keep roads and walkable sidewalks separate in the navigation data. Mark only tree trunks, solid building footprints, fence posts, and bench supports as blocked; leafy canopies and roof overhangs should not make the entire visible art footprint impassable. Every house doorway must lead to a valid approach tile. The plaza must retain multiple free cells after resident occupancy.

## Tiled and rendering constraints

Use the current finite, orthogonal embedded-tileset JSON format with 16×16 map tiles. Keep layer order explicit and simple: `ground`, `terrain-details`, `roads`, `sidewalks`, `ground-decorations`, `building-bases`, `depth-sortable-objects`, `collision`/`navigation`, `spawn-points`/`entrances`, then `foreground`. Use map tile layers for regular terrain and tile objects for multi-tile houses, trees, lamps, benches, and the fountain. Give tall objects a bottom/foot anchor and sort them against Residents by their ground contact point; use a foreground layer only for verified overhangs.

The current loader accepts embedded tilesets and point, rectangle, and tile objects, but rejects infinite/chunked maps, external TSX, polygons, and rotated objects. Do not author those features. Collision should be sparse and tied to physical ground contact, not derived from visible sprite rectangles. Keep the current `WorldMap`/renderer interfaces; expose semantic asset IDs to the map and keep paid source filenames inside the build-time asset pipeline.

## Visual validation still required

The inspected source previews establish a good 16×16 subset but do not prove the final scene is balanced. Review the integrated local map for tile seams, object scale, entrances, spawn clearance, depth ordering, foot anchors, camera bounds, and path connectivity. Verify nearest-neighbor sampling in a native build when the platform toolchain is available. Do not add raw contact sheets or paid artwork to documentation or a public source repository.
