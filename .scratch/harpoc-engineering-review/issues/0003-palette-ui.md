# 0003 — Palette labels and narrow-width usability

Status: ready-for-human

## Scope

Fix labels for one-word palette IDs and keep palette choices usable at narrow widths with the existing visual style.

## Acceptance

- One-word palette IDs render an intelligible label.
- Palette buttons wrap or scroll without clipping at narrow widths.
- Existing button style and accessibility labels remain intact.

## Validation

Add a label helper test if practical and typecheck the editor changes.

## Implementation evidence

- Palette and semantic asset labels use a shared pure formatter; a one-word palette ID such as `rose` now displays as `Rose`.
- Palette buttons retain their existing tile style and use a separate wrapping row so the set remains reachable on narrow screens.
- Label test RED was blocked when importing the React Native component into Jest because Skia is ESM-only in this test setup. The formatter was isolated into a small pure helper and the focused test passed with the appearance option suite (4/4). No component rendering or narrow-device capture was available in this check.
