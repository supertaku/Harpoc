# P2-M8/M9/M10 — Premium character catalog, studio, and animation

Status: ready-for-human

## Scope

Map verified Modern Interiors character parts into the existing `Appearance` contract and compositor. Upgrade the in-app studio to show only compatible, actually supported categories and preview assets without recomposing every resident.

## Expected behavior

- Stable semantic IDs; no persistent array indices or source filenames.
- Correct per-frame direction, offsets/pivots, layer ordering, and accessory alignment for all claimed animations.
- Independent clothing only if separable, compatible assets are supplied and verified; otherwise retain complete outfit presets and report the limit.
- Valid category thumbnails, selection indicators, none/reset/randomize/save/cancel where supported.
- Bounded, on-demand composition and texture caches; cancel restores the previous appearance.

## Dependencies

Issue 0002 character inventory and issue 0003 asset provider/catalog contracts.

## Validation

Focused manifest, compatibility, animation-frame, and appearance-state tests; typecheck; inspect local character and frame previews. UI/modal, screen-reader, and native performance behavior require a component harness/device and must remain marked unverified if unavailable.

## Implementation outcome

The adult Premium catalog, assembled directional preview, idle/walk selector, and bounded thumbnail/preview cache are integrated. The catalog exposes supported adult skin, eyes, hair, whole-outfit, and selected accessory options. Child parts, separate tops/pants/shoes, interaction animations, persistence, and device visual/accessibility checks remain outside the implementation.
