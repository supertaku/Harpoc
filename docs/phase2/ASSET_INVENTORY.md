# Phase 2 asset inventory

Status: source inventory captured 2026-12-12 and updated with the selected runtime subset. The source pack folders are treated as immutable. No source artwork was edited, moved, uploaded, or executed as part of this inventory. `Character Generator 2.0 Setup.exe` was not run.

## Selected runtime subset

The Phase 2 pipeline now selects 93 semantic definitions backed by 92 unique local source PNGs: 10 Modern Exteriors environment definitions, 7 Modern Interiors room/furniture definitions, 75 adult character definitions, and 1 animated environment sheet. It processes selected 16×16 source variants and crops verified atlas cells where required. The unique selected source files total 2,776,450 bytes; the deduplicated processed output totals 204,119 bytes. Source and output hashes for each selected definition are written to the ignored `.tmp/phase2/limezu-processing-report.json`. These subset-processing figures do not re-hash or establish integrity for the complete supplied archives.

The additional environment source is `3_Animated_objects/16x16/spritesheets/animated_wall_candle.png`, a 48×32 PNG copied unchanged as three adjacent 16×32 frames. Its source GIF documents three 100 ms frames; the selected PNG frame slices were compared with those visible frames during review. The map uses one wall-candle instance in the LimeZu shared home. This is a single, deliberately limited ambient sequence, not general GIF support.

The app uses these files only through the local LimeZu provider and static Metro mappings. Processed premium art remains under the ignored `assets/generated/premium/` directory. The exact downloaded source releases are still unverified, and native rendering/performance have not been assessed.

## Source snapshot

| Source | Files | Bytes | Notes |
| --- | ---: | ---: | --- |
| `Harpoc Assets/modernexteriors-win/` | 40,483 | 244,742,607 | Three Modern Exteriors resolution trees plus license, palette, and readme. |
| `Harpoc Assets/moderninteriors-win/` | 52,969 | 163,405,005 | Interior assets, character parts, animated objects, UI elements, home designs, palettes, and notices. |
| `Harpoc Assets/Character Generator 2.0 Setup.exe` | 1 | 73,482,946 | Separate desktop installer. Never run or include in Harpoc. |
| **Total** | **93,453** | **481,630,558** | 494 directories; about 459.4 MiB. |

Counts were gathered recursively from the supplied folder. Extensions found: 91,042 PNG, 2,256 GIF, 70 ASE, 23 Aseprite, 48 INI, 8 TXT, 4 ZIP, 1 PDF, and 1 EXE. Three `OLD.zip`/legacy archives are present inside the asset trees; this inventory did not extract them. These counts describe files, not unique artworks or validated runtime assets.

The extracted local folder names do not identify the exact downloaded release versions. The official product pages currently advertise Exteriors `Modern_Exteriors_v42.3` / version 115 and Interiors `Modern_Interiors_v41.4`, but that online metadata does not prove the local extracted folders match those releases. Keep the local versions marked **unverified** until purchase download metadata or a source manifest establishes the match. See the official [Modern Exteriors](https://limezu.itch.io/modernexteriors) and [Modern Interiors](https://limezu.itch.io/moderninteriors) listings.

## Modern Exteriors

| Source tree | Files | Bytes | Contents |
| --- | ---: | ---: | --- |
| `Modern_Exteriors_16x16/` | 13,530 | 54,570,483 | 13,081 PNG, 429 GIF, 18 INI, 1 TXT, 1 ZIP. |
| `Modern_Exteriors_32x32/` | 13,436 | 81,456,336 | 12,986 PNG, 430 GIF, 18 INI, 1 TXT, 1 ZIP. |
| `Modern_Exteriors_48x48/` | 13,514 | 108,539,416 | 13,070 PNG, 430 GIF, 12 INI, 1 TXT, 1 ZIP. |

The resolution trees include a large complete tileset and theme-sorted named singles. In the 16 px tree, the visible categories include terrain and fences, city terrain/props, generic and modular buildings, villas, garage sales, work sites, shopping/markets, vehicles, camping, hotel/hospital, school, swimming pool, police/fire stations, office, garden, graveyard, subway/train, beach, post office, military base, and additional houses. Separate folders contain animated GIFs, sprite sheets, animated terrain, vehicles, engine-specific autotiles, and Character Generator add-ons.

The complete atlas PNG headers report RGBA with alpha at these dimensions: 2,816 × 8,224 (16 px set), 5,632 × 16,448 (32 px set), and 8,448 × 24,672 (48 px set). The Phase 2 selection uses the 16×16 variant to match Harpoc's logical grid and texture limits; native visual comparison remains pending. Do not load all three variants.

## Modern Interiors

| Pack folder | Files | Contents |
| --- | ---: | --- |
| `1_Interiors/` | 48,226 | PNG-only room/interior theme assets, with 16×16 (16,074), 32×32 (16,163), and 48×48 (15,989) variants. |
| `2_Characters/` | 2,706 | Character Generator PNG exports and source files. |
| `3_Animated_objects/` | 1,870 | 940 GIFs and 930 PNGs. |
| `4_User_Interface_Elements/` | 30 | 24 GIFs and 6 PNGs included in this supplied Interiors folder; this is not evidence that the separately sold Modern UI pack was purchased. |
| `6_Home_Designs/` | 132 | PNG home-design references. |
| `Palettes/` | 2 | PNG palette references. |

`1_Interiors/` has matching 16×16, 32×32, and 48×48 trees with 81 category directories per resolution. `Room_Builder_*` and `Interiors_*` sheets are present alongside the individually themed furniture/interior art. The folder structure represents interior architecture, floors/walls, furnishings, room examples, and themed props; the contents must be selected deliberately rather than copied wholesale.

### Character Generator source folders

The raw PNG sprite components are already included in the Modern Interiors pack and are organized into three resolution variants. The adult and child category counts below are files per resolution, excluding non-resolution documentation/source files:

| Category | 16×16 PNG files | Notes |
| --- | ---: | --- |
| Premade characters | 20 | Complete character examples. |
| Accessories | 84 | Modular accessories. |
| Bodies | 9 | Adult body/skin variants. |
| Bodies_kids | 4 | Child body variants. |
| Books | 6 | Held/interaction item layer. |
| Eyes | 7 | Adult eye variants. |
| Eyes_kids | 6 | Child eye variants. |
| Hairstyles | 200 | Adult hair styles/color variants. |
| Hairstyles_kids | 30 | Child hair styles/color variants. |
| Outfits | 132 | Adult outfit layer files. |
| Outfits_kids | 7 | Child outfit layer files. |
| Smartphones | 5 | Handheld item layer. |

The same PNG counts are present in the 32×32 and 48×48 versions. The 2,706-file character folder also contains 70 `.ase`, 23 `.aseprite`, 3 GIF, and 1 TXT source/reference files; there is one additional ZIP elsewhere in the Characters tree. The setup EXE is outside these raw asset folders and remains unused.

A visual inspection of `Bodies/16x16/Body_01.png` confirmed an RGBA sheet with labeled, uneven animation rows (including idle, walk, sit, sleep, phone, gift, pick-up, lift, throw, hit, punch, stab, gun, shoot, and hurt actions). Its 927 × 656 image area and the separate part sheets do not support assuming one uniform frame grid. For the inspected Body, Outfit, Hairstyle, and Eyes examples, PNG headers report 8-bit RGBA with alpha; verified frame rectangles, row offsets, pivots, direction order, and component compatibility remain to be documented by the character mapping workstream. Unsupported actions such as combat should not be exposed as Harpoc behavior.

## Inventory limits and processing guidance

- Folder names and filenames are useful classification hints; they do not establish visual semantics or frame layouts by themselves.
- The source pack is too large to bundle wholesale. Choose a cohesive, small runtime subset and hash the exact source files selected for processing.
- Preserve transparent pixels and use nearest-neighbor handling for pixel-art resampling. Retain frame bounds and pivots from inspected data.
- Contact sheets and any generated paid-art previews belong under ignored `.tmp/phase2/` only. No restricted artwork is embedded in this document.
- The repository has no `.git` metadata, so tracked state and historical cleanliness cannot be checked. The root `.gitignore` now excludes `/Harpoc Assets/` and `/assets/generated/premium/`; this is a rule inspection only, not a Git tracking check.
- Selected SHA-256 license-file evidence is recorded in [asset licenses](ASSET_LICENSES.md). The deterministic preparation report contains source and output hashes for each selected runtime definition; it does not hash every file in the full source archives.
