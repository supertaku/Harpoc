# P2-M7 — Furnished interior scenes and transitions

Status: ready-for-human

## Scope

Create one or a few reusable furnished interiors from Modern Interiors and add stable exterior/interior scene transitions using display-safe resident state only.

## Expected behavior

Doorways, scene IDs, entry/exit points, collision, navigation, bounds, and return positions are explicit. Residents remain unique, searchable, and summonable across scenes. Scene assets load lazily; no account, credential, or secret state enters scenes. Family/home associations are not invented where Phase 1 has no such domain model.

## Dependencies

Issue 0003 catalog and issue 0004 exterior/home anchors. Establish the scene contract before renderer integration.

## Validation

Scene transition/pathfinding tests cover enter, exit, invalid doorway, repeated transition, return position, scene-specific map assets, and search/summon without duplicate Residents. Visual capture remains local.

## Implementation outcome

The 14×12 furnished shared home is wired through the current scene/renderer path with controlled entrances, return spawns, and cross-scene resident behavior. The Home control is gated until the Premium pack is ready. Family-to-home assignments, additional family/apartment templates, and native visual transitions remain unavailable.
