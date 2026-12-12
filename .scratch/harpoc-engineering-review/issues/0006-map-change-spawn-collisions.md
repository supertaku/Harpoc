# 0006 — Prevent spawn collisions after map/geometry changes

Status: ready-for-human

## Scope

Ensure map pack/geometry changes cannot assign multiple Residents to the same spawn tile, including Premium-to-Basic transitions at 120 residents and reduced motion. Preserve same-map positions, scene return markers, and atomic summon/drag behavior.

## Acceptance

- Distinct walkable spawn tiles are assigned when available after a map/geometry re-seed.
- Existing same-map positions and return markers remain stable.
- Summon/drag command atomicity and collision avoidance remain covered.

## Validation

Add deterministic simulation regressions for 120 residents and map shrink, then focused simulation/world tests.

## Implementation evidence

- Stable resident seeding reserves each walkable tile as it assigns positions and searches for the nearest unoccupied walkable position. When there are more Residents than walkable tiles, it retains the established nearest-walkable fallback.
- The 120-Resident Premium-to-Basic collision regression, same-map position preservation, focused return-marker priority, and fully blocked map case pass in the simulation suite (8/8).
- `CommunityMapRenderer` supplies focused return-marker IDs when reseeding after map changes. Existing summon and drag command handling remains in place.
