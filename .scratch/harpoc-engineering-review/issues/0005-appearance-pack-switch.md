# 0005 — Preserve confirmed appearance across provider switches

Status: ready-for-human

## Scope

Keep confirmed user appearance choices when switching asset packs while retaining deterministic fixture defaults as a separate concept. Define cancel/reset semantics and test.

## Acceptance

- Provider changes do not overwrite confirmed resident appearances.
- Provider-specific resolution may fall back safely without mutating stored choices.
- Fixture-generated defaults remain deterministic and distinct from user-confirmed choices.
- Cancel discards only draft edits; reset returns to the current deterministic baseline for the selected resident/provider, then confirmation persists it in memory.

## Validation

Add pure appearance state/resolution tests. Preserve current modal behavior and testable boundaries.

## Implementation evidence

- Confirmed Resident appearances are kept in their own map and take precedence over per-provider fixture defaults; provider changes no longer replace those confirmed choices.
- Fixture defaults are deterministic per provider and Resident. Cancel clears only the draft; Reset returns the current provider baseline while preserving the Resident appearance ID.
- Pure state tests cover confirmed precedence, separate fixture maps, and reset semantics. The route still passes the same modal callbacks; no React Native component harness is configured.
