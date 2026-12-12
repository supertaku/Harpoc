# P2-M11–M15 — Safe visual polish and environment animation

Status: ready-for-human

## Scope

Polish the community overlay and character selection/search/summon behavior with accessible UI and selected ambient sprite animations. Review image/GIF and family/SSO requirements against actual Phase 1 capabilities.

## Expected behavior

- Keep current search, resident shortcuts, gestures, and selection accessible and display-safe.
- Pause off-screen/background animations and respect reduced motion where supported.
- Do not add user image/GIF import until a verified protected media-storage path exists.
- Do not create real Family/SSO/account features or secret-bearing dialogue as a visual task. Clearly mark their current absence.

## Dependencies

Issues 0004–0006 scene, asset, and character contracts.

## Validation

Focused tests for lifecycle/reduced-motion selection and animation pausing. Accessibility/device behavior remains unverified where no device or RN component harness is available.

## Implementation outcome

P2-M15 now includes one exact-sheet-guarded Premium-home wall-candle loop: three 16×32 frames at 100 ms, nearest-neighbor sampling, bounded texture caching, live-camera off-screen pause, AppState suspension, and reduced-motion frame zero. M11 user image/GIF import remains blocked on protected storage; M12 Family/SSO integration is not started. Vault-lock animation suspension is unavailable without M6.
