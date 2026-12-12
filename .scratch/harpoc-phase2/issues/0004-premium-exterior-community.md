# P2-M5/M6 — Premium exterior community

Status: ready-for-human

## Scope

Establish a concise visual direction and create a compact Modern Exteriors neighborhood using only the current Tiled loader's supported format and the premium semantic catalog.

## Expected behavior

The larger-than-viewport map includes a central plaza with free spawn tiles, homes/entrances, connected sidewalks, a park, roads/crossings, deliberate walkability/collision, map-defined props, and foot-position depth ordering. Existing camera, pathfinding, resident movement, search/summoning, and drag/drop behavior remains.

## Dependencies

Issue 0003's semantic asset IDs and static texture registry. New map data should be owned separately from shared registry code.

## Validation

Map loader and navigation tests cover map dimensions, tile/object asset IDs, collision, valid routes, and plaza candidates. Inspect local screenshots/contact sheets. Do not claim device rendering or benchmark results without a device.

## Implementation outcome

The 30×48 Premium community map and selected actual Exteriors assets are integrated and covered by map/navigation tests. The map is beyond the viewport and provides a plaza, residential entrances, paths, collision/navigation, and depth-sortable props. Native visuals, camera smoothness, and collision/depth presentation remain unverified.
