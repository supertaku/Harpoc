# 0002 — Exclude animation-only frame IDs from customization options

Status: ready-for-human

## Scope

Prevent generated animation-frame semantic IDs from appearing as selectable body/top/pants/shoe options or being selected by defaults/randomization. Preserve base IDs that also back directional frames. Do not change Premium catalog options.

## Acceptance

- Generated development frame-only IDs are absent from option lists and defaults/randomization.
- Base character IDs that also serve as directional animation textures remain valid options.
- Premium catalog choices remain byte-for-byte equivalent in membership.

## Validation

Add focused catalog and appearance tests for the development manifests and Premium manifest behavior.

## Implementation evidence

- Catalogs for `placeholder` and `alternate` now exclude generated `character.animation.*` frame definitions from body, core-layer and hair option lists. The base `character.body.standard` remains selectable even though the idle animation references it.
- Defaults still come from declared character combinations, and randomization now samples only eligible catalog choices.
- Premium behavior is guarded by a membership test (9 body choices and 24 full outfits) when private art is prepared. A no-art Jest run instead verifies the optional provider remains absent.
- The focused test failed before the change because 22 animation body frame IDs per built-in pack appeared as bodies. `npm.cmd test -- --runInBand tests/features/customization/appearanceOptions.test.ts` then passed 4/4 tests.
