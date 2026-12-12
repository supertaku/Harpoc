# Phase 2 asset licenses and attribution

Status: local license review recorded 2026-12-12. This documents the supplied license text and official product listings; it is not legal advice. Do not publish the raw purchased art or generated art as a reusable pack. Public distribution of the app's dynamic character catalog needs clarification before release, as required by the Phase 2 plan.

## Supplied license files

| Pack/source | Supplied terms observed | Harpoc handling |
| --- | --- | --- |
| Modern Exteriors | `Harpoc Assets/modernexteriors-win/Modern_Exteriors_License.pdf` says the asset may be edited and used in commercial or non-commercial projects, including open-source projects; it prohibits reselling or distributing the asset and edited asset to others; LimeZu credit is required. The scanned one-page PDF was rendered and visually read. | Credit LimeZu with the official link in app-accessible credits and project documentation. Keep source assets and generated premium artwork out of public source control. Do not offer sprite-sheet export or asset-pack download. |
| Modern Interiors | `Harpoc Assets/moderninteriors-win/LICENSE.txt` says the full asset may be edited and used in commercial or non-commercial projects; it prohibits reselling or distributing the asset and edited asset to others; credit to `limezu.itch.io` is required. | Same private-source and no-standalone-redistribution safeguards. The supplied license applies to this asset pack; do not infer it licenses unrelated packs. |
| Character Generator 2.0 | `THIRD-PARTY TOOLS.txt` identifies a Character Generator tool link; the installer is `Harpoc Assets/Character Generator 2.0 Setup.exe`. The supplied pack license does not state terms for redistributing that desktop program. The official [Character Generator 2.0 page](https://legendaryswordsman2.itch.io/character-generator) describes it as a downloadable tool for the Modern Interiors pack. | The installer was not run, copied, or integrated. It is not an app dependency. Harpoc uses the raw sprite PNGs included in Modern Interiors instead. Revisit attribution/permission if the tool or its generated output is ever used. |

The Exteriors and Interiors product pages repeat the project-use, non-redistribution, and credit requirements: [Modern Exteriors](https://limezu.itch.io/modernexteriors) and [Modern Interiors](https://limezu.itch.io/moderninteriors). The Exteriors page expressly mentions open-source project use while also prohibiting distribution of the asset. Neither supplied license precisely explains how a public source repository containing a dynamic, end-user-selectable character catalog should be treated. The stricter Harpoc policy is to keep the paid art out of public source control and obtain clarification before public distribution of a build that bundles that catalog.

The supplied Modern Interiors `THIRD-PARTY TOOLS.txt` names the tool as “Character Generator Tool by 0a3r”; the official product page lists MrSwordsman as the publisher. Neither attribution is being applied to Harpoc's runtime because the tool is not used. The purchased artwork credit that is required for current use is LimeZu.

## Required safeguards

- `/Harpoc Assets/` is excluded in the root `.gitignore` and remains the immutable original source. `.git` is absent in this workspace, so Git tracking/history could not be inspected or verified.
- `/assets/generated/premium/` is excluded from source control. Keep generated sheets, contact sheets, and other restricted intermediates in ignored `.tmp/phase2/` unless the build pipeline explicitly stages only approved runtime files.
- Never ship source archives, the desktop installer, old/legacy ZIP files, Aseprite authoring files, full unused resolution sets, or local contact sheets in an application build.
- Bundle only files required by Harpoc. Do not provide user-facing export or download of individual source or generated asset sheets. Do not claim that a JS bundle, atlas, or APK makes included artwork impossible to extract.
- App-accessible credits are required before release. The current Credits screen links LimeZu and the official Exteriors/Interiors pages; retain this surface in any release UI. Do not attribute an unused generator tool as an implemented dependency.
- The supplied product licenses allow project use but do not spell out the risk of redistributing a large, dynamic customization catalog as part of an app build. Confirm that interpretation with the rights holder before a public release.

## Current local integration

The pipeline prepares a selected 93-definition subset from 92 distinct processed PNGs for local use; the public app source/archive must not contain the raw or generated paid artwork. `CreditsModal` exposes the official LimeZu Exteriors and Interiors pages from the app. This satisfies the in-app attribution surface in the current prototype, but it does not resolve whether a publicly distributed build may include the complete selectable character catalog. Keep that release decision with the rights holder or the user's legal review.

## Selected SHA-256 evidence

These SHA-256 hashes were calculated from the current local source bytes while this inventory was prepared. They provide a reproducible selected-file reference, not a full-pack or before/after integrity proof; the full source tree has not been hash-indexed.

| Local source path | Bytes | SHA-256 |
| --- | ---: | --- |
| `Harpoc Assets/modernexteriors-win/Modern_Exteriors_License.pdf` | 174,676 | `64AAE67044CCFC7E1E059A49B4A30DE438E7834BBF7EFDCD59BC9902457B6EC1` |
| `Harpoc Assets/modernexteriors-win/READ_ME.txt` | 239 | `6650F08FF8DAF16A96582DEBEA0ACE912D1F44FCC18F1539A1979E0BF82C7A49` |
| `Harpoc Assets/moderninteriors-win/LICENSE.txt` | 320 | `E33EFFD51253BB90C0D83FB555405F300273E9772D5EB84105327B6FA3EAB4C5` |
| `Harpoc Assets/moderninteriors-win/READ_ME.txt` | 268 | `50F0651CBF6BA303A7E351EFB218507BCB65CC6A22CFF67BC984301200A25DCC` |
| `Harpoc Assets/moderninteriors-win/THIRD-PARTY TOOLS.txt` | 106 | `D08A9E8787FE1D403EBDDAD2289303D715F1D7DA8A5B407066A272A388A3B67E` |
| `Harpoc Assets/Character Generator 2.0 Setup.exe` | 73,482,946 | `02A368BFA70E0F0E0B36F1757CDF02B85CA2D74FE01B404F8AD81129706E3075` |
