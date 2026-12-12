# 0009 — Review narrow provider and Credits failure handling

Status: ready-for-human

## Scope

Consider narrow, user-visible error handling for provider loading and Credits links only when the resulting behavior remains clear and accessible. Do not introduce blanket catches that hide configuration errors.

## Acceptance

- Runtime failure either reports a clear actionable state or remains a fail-fast developer error.
- Credits link failures do not silently pretend to open; accessible labels and controls remain available.

## Validation

Add focused tests only if a pure failure transition is introduced; otherwise document source review and run typecheck.

## Implementation evidence

- Provider-load rejection is now caught at the pack-selection boundary and surfaced as an assertive accessible message directing the user to switch to another pack; the error is cleared on the next load attempt.
- Credits link errors use a focused async helper and native accessible alert with the specific pack page and retry guidance. The helper test covers rejected and successful link opens.
- The helper is covered in the full Jest suite (39 suites, 282 passed, one skipped), and TypeScript typecheck passed. The route error state is a direct, narrow effect catch; no renderer or state-management layer was introduced.
