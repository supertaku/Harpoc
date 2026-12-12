# M15-A — Validate development asset packs on disk

Status: ready-for-human

## Expected behavior

Add a local command that checks the two built-in development packs, `placeholder` and `alternate`, from their checked-in manifests and texture files. For each pack, run the canonical `validateAssetManifest` validator first. For a structurally valid manifest, verify that every declared `texturePath` resolves under that pack's `assets/<pack-id>/` directory to an existing regular file. Report pack and manifest/asset path for each failure, return a nonzero exit code if any pack fails, and return zero with a concise summary when all packs pass.

The command is for in-repository development assets only. Keep validation rules in the existing manifest validator rather than duplicating them; use existing dependencies or Node built-ins and add no package dependency. The command must not modify manifests or textures, inspect files outside the repository's built-in packs, or rely on premium asset files.

## Files

- `scripts/assets/validate-manifests.cjs` — new executable local validation command; if the existing TypeScript validator cannot be consumed cleanly from CommonJS, use a narrowly scoped script format supported by the installed Node/TypeScript toolchain and record the exact invocation in the package script.
- `package.json` — add `npm run validate:assets`.
- `tests/assets/validateManifestsCli.test.ts` — test-engineer owned focused CLI coverage; add this file only if needed by the public command behavior.

Do not edit the M5 appearance resolver, asset manifests, or generated textures for this issue.

## Dependencies

- Existing `src/assets/validation/manifest.ts` public validator.
- Existing `assets/manifests/placeholder.json`, `assets/manifests/alternate.json`, and their in-repository pack texture directories.
- No dependency on M2/M3/M4/M5 implementation. M5-A may change asset typing or validation code; preserve the `validateAssetManifest` contract and coordinate any required edits rather than adding parallel validation rules.

## Acceptance criteria

- AC1: One documented npm command checks both built-in manifests through `validateAssetManifest` and checks all referenced texture files.
- AC2: Invalid manifests are reported before file resolution; unsafe paths cannot be used to inspect outside the corresponding pack directory.
- AC3: Missing or non-file texture references and malformed manifests produce actionable output and a nonzero exit status; clean packs produce a zero exit status.
- AC4: The command is read-only and introduces no third-party dependency or premium asset access.

## Validation

- Test-engineer verifies success on the checked-in packs, invalid manifest handling, missing texture reporting, path containment, and process exit status through the public command/helper seam.
- Run the focused CLI tests, `npm run validate:assets`, and `npm run typecheck`.
- Tech-lead reviews canonical validator reuse, path handling, output clarity, and compatibility with the project's installed Node/tooling version. Document-writer records the command in the existing asset documentation after review.

## Implementation handoff

- Added `npm run validate:assets`, invoking `node --experimental-strip-types scripts/assets/validate-manifests.cjs`.
- The script imports `validateAssetManifest` from the existing TypeScript module and validates only the checked-in `placeholder` and `alternate` manifests.
- Texture references are checked after structural validation. Resolution is constrained to `assets/<pack-id>/`; pack roots, path segments, texture files, and manifest files reject symbolic links, and final texture targets must be regular files.
- The script reports pack, asset/manifest path, issue code, and message; it sets a nonzero exit status on failures and prints a concise summary on success.
- No dependencies, assets, or manifests were changed. The installed Node version is v26.13.0 and its help lists `--experimental-strip-types`, which the package script uses to load the canonical `.ts` validator without duplicating its rules.
- Developer did not run tests, the asset command, typecheck, or export. Test-engineer should validate missing and non-file textures, malformed manifests, containment/symlink handling, and exit status; tech-lead review follows.

This tooling validates only current generated development packs; general premium asset integration remains deferred until the user supplies licensed files.

## Test-engineer verification

- `npm test -- --runInBand tests/assets/validateManifestsCli.test.ts`: passed, 1 suite / 6 tests; the symlink case was skipped because this Windows environment returned `EPERM` when creating a symlink.
- Covered the public npm command against both checked-in packs, invalid metadata before texture resolution, malformed JSON, missing texture, directory-as-texture, and traversal rejection.
- `npm run validate:assets`: passed for both packs (98 assets each). Node emitted a `MODULE_TYPELESS_PACKAGE_JSON` warning while loading the TypeScript validator, but the command exited successfully.
- `npm run typecheck`: passed after M2 issue 0015 supplied the renderer projection adapter.
- The CLI test uses `shell: true` for `npm.cmd` on Windows; Node emitted a `DEP0190` warning in Jest. It is a test-launch warning, not a production-command failure.

## Tech-lead review

### Standards

- No blocking code-standard finding. The command reuses `validateAssetManifest` before texture checks (`scripts/assets/validate-manifests.cjs:72-75,117-124`), adds no package dependency, and performs only read operations.
- Static path review found no escape path: roots are checked with `lstat`, texture paths are checked against the pack root, and each segment is checked for symlinks and file/directory type (`scripts/assets/validate-manifests.cjs:13-25,34-65,85-105,137-149`). This includes Windows path separators through Node's platform `path` implementation, while manifest paths are also validated by the canonical validator.
- The recorded Node v26.13.0 check supports the selected `--experimental-strip-types` invocation. The project does not declare a minimum Node version, so the CLI's compatibility with older Node installations is unspecified. The test report also records a non-fatal `MODULE_TYPELESS_PACKAGE_JSON` warning during validator import; neither is a blocker for the installed environment.
- Windows symlink behavior remains unverified at runtime because the only symlink test was skipped after Windows returned `EPERM` (`tests/assets/validateManifestsCli.test.ts:128-143`). The code rejects symlinks statically. A Windows CI run with symlink privileges or a directory-junction fixture would strengthen the evidence; no confirmed defect was found.

### Spec

- AC1, AC3, and AC4 are supported by the command and recorded tests. AC2 is supported by validator-first execution and per-segment containment/symlink checks. The traversal test reaches canonical-validator rejection before the script's own containment branch (`tests/assets/validateManifestsCli.test.ts:114-125`), so direct runtime coverage of the latter branch is a non-blocking test gap.
- The command follows the local-only development-pack scope and introduces no premium asset access. The planned document-writer update remains outstanding; the issue explicitly places it after this review.

**Review result:** no blocking correctness or scope findings. Keep `Status: ready-for-human` for the pending documentation handoff. This review inspected the current scoped files; the repository has no `.git`, so a fixed-point diff review was unavailable. No checks were run during this review.

## Documentation handoff

- Added a `Validate the checked-in packs` section to `docs/ASSET_MANIFEST_SPEC.md` describing the command, checked-in manifest and texture-path scope, read-only and premium-asset boundary, verified Node version, non-fatal module warning, older-runtime limitation, and the fact that image contents and dimensions are not decoded or cross-checked.
- No tests or checks were run during documentation.

Status: ready-for-human
