# Harpoc Phase 2 — implementation scope

Scope source: the user-provided Phase 2 plan at `C:\Users\JoshuaRetrita\.codex\attachments\7580c8b7-cd98-4fc5-90ef-2c52fe795b93\Pasted text.txt`, together with the original Harpoc plan and project rules.

## Goal

Integrate a carefully selected, licensed subset of Modern Exteriors and Modern Interiors through the existing semantic asset registry. Improve the community map, resident art and animation, character studio, interiors, and visual polish without rewriting the world engine or introducing secret-bearing state into the renderer.

## Shared contracts

- Original purchased files under `Harpoc Assets/` remain read-only. Do not execute the Character Generator installer. Work only in `.tmp/phase2/` and generated local runtime output.
- All premium source and generated artwork stays out of source control and public documentation. Release bundles include only the selected files needed for the app; source archives, tools, unused resolutions, and contact sheets are excluded.
- Feature code addresses stable semantic IDs only. Do not store filenames, list indices, or sheet coordinates in Appearance state.
- Keep Metro asset references static. Build a bounded catalog and ensure placeholder mode works when local premium assets are absent; a premium build must fail clearly if required files are unavailable.
- Retain the existing map loader, renderer, navigation, simulation, gesture, asset registry, and cache seams. Extend only where actual asset requirements demand it.
- Renderer and simulation data remains display-safe. No Account, Credential, vault, family-authentication, or private-media data enters world state, renderer props, navigation parameters, or logs.
- Existing Phase 1 has no persistent user data or migration target. Do not invent a vault/schema migration to satisfy visual asset work. Keep fictional prototype state in memory.
- Do not claim native/device, performance, security, or licensing verification without evidence.

## Work items

1. P2-M0 — baseline assessment (complete; see `docs/phase2/BASELINE_ASSESSMENT.md`).
2. P2-M1/M2 — inventory, license review, attribution, and repository/build protection.
3. P2-M3/M4 — deterministic discovery/preparation/validation and LimeZu provider.
4. P2-M5/M6 — visual direction and compact exterior neighborhood using supported Tiled features.
5. P2-M8/M9/M10 — verified character catalog, customization, compositor, and animation mapping.
6. P2-M7 — reusable furnished interior and controlled scene transitions.
7. P2-M11/M12/M13/M14/M15 — compatible resident visuals, display-safe family/cross-scene behavior where existing domain contracts support it, UI polish, and restrained environmental animation. Private image/GIF features remain blocked unless protected storage is verified.
8. P2-M16/M17/M18/M19 — legacy mapping assessment, focused tests, runtime evidence, performance/security limitations, independent review/remediation, build assessment, and delivery docs.

## Acceptance

Premium art loads through the existing registry, the world and supported characters use a coherent selected subset, stable appearance IDs and placeholder fallbacks remain, the in-app studio exposes only verified categories, existing working Phase 1 behavior remains, premium files are protected from accidental source publication, and all limitations are accurately reported. `READY_FOR_USER_VALIDATION` does not mean production-ready; security validation remains pending until native checks are available.
