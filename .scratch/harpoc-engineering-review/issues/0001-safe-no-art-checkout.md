# 0001 — Safe no-art checkout and asset preparation

Status: ready-for-human

## Scope

Make fresh checkout/test/build flows safe when ignored Premium PNGs are absent. Preserve generated premium behavior in this prepared checkout and keep all local premium sources and outputs ignored. Confirm the asset preparation lifecycle and generated Metro references before choosing a minimal reversible fix.

## Acceptance

- Missing private source files do not break the intended placeholder test/build path.
- Premium mode still fails clearly when required private sources are missing.
- No premium PNGs are tracked, copied, or altered.
- Missing-art regression is exercised in a disposable isolated fixture.

## Validation

Inspect `package.json` hooks, Expo asset imports, the preparation script and manifest. Run isolated fixture tests plus both asset validators after the implementation.

## Implementation evidence

- `npm test` now runs `prepare:premium-assets -- --mode=auto` first. In a fresh checkout with no private source directory, auto preparation disables the optional Premium provider and produces an empty static Metro source table.
- Auto preparation validates and skips an already valid pack, leaving this prepared checkout's ignored 92 PNGs and generated module untouched.
- `tests/assets/limezuAssetsPipeline.test.ts` exercises absent-source auto mode, a valid-pack no-op, and a disposable no-art `npm test` lifecycle that runs the actual customization Jest suite plus an explicit optional-provider absence test.
- The isolated source-absent and valid-pack preservation regressions pass. The full no-art lifecycle passes 2 suites/5 tests; the pipeline suite passes 8/8.
- `npm.cmd run validate:premium-assets` passed (93 definitions). The test prehook validated the already-prepared workspace without changing its generated module timestamp/hash or 92-image count.
