# 0007 — Guard native build commands against evaluation identity

Status: ready-for-human

## Scope

Add symmetric fail-fast protection around default Android commands when local native project identity is evaluation-only. Do not regenerate, overwrite, or switch native projects. Keep the explicit evaluation Android build usable. Restrict or clearly fail an unsupported evaluation iOS profile.

## Acceptance

- Default Android run/build refuses an evaluation-only local `android/` project before Expo can modify it.
- Evaluation Android build continues through the dedicated script.
- Evaluation iOS configuration cannot imply equivalent isolation.
- No native project files are regenerated or changed.

## Validation

Add isolated script/config tests and inspect command lifecycle ordering.

## Implementation evidence

- `preandroid` and `preios` now run `scripts/evaluation/guard-native-build.mjs` before asset preparation. Android rejects evaluation-only local identity without touching the native project; an explicit production native identity remains allowed. Evaluation iOS fails with a clear unsupported-profile message.
- `tests/config/nativeBuildGuard.test.ts` passes 5/5, covering command behavior in isolated projects. In this checkout, `npm run android` stopped in `preandroid` before Expo or asset preparation.
- The evaluation Android build script retains its isolated identity validation and now uses asset `auto` preparation so a valid prepared pack is not rewritten.
