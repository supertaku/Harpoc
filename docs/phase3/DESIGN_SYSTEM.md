# Phase 3 design system

Status: in progress. Tokens are implemented in `src/ui/theme.ts` and used by the community screen, renderer, credits modal and customization controls.

## Visual direction

- Dark navy canvas and raised teal surfaces preserve contrast with the colorful map.
- Mint marks search and navigation; amber marks selection and customization.
- Translucent navy controls float above the full-bleed community map; unavailable actions stay hidden.
- Spacing and radii use shared tokens; interactive controls target at least 48 dp where the current layout allows it.
- The community map retains crisp nearest-neighbor pixel art. Screen typography remains native system text.

## Tokens

`palette` defines canvas/surface layers, primary and muted text, mint/amber accents, selected/disabled/success/warning/destructive states, and map/badge colors. `spacing` defines 4, 8, 12, 16, 20 and 24 dp steps. `radii` defines 12 dp controls, 16 dp pills, 20 dp cards and a full capsule.

## Validation limits

Round 0 and Round 1 establish a partial visual baseline. Standard default, Find and selected states have device captures. Large-text behavior, screen-reader order, pressed/focus contrast and touch-target bounds still need device validation. No vault or credential screens are represented by these tokens.
