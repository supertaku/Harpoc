# Harpoc engineering review remediation

Status: ready-for-agent

## Scope

Implement the validated findings from GPT-6.3 Astra High's independent review, as summarized in the delegated engineering review brief. The separately referenced Master Implementation Plan was not available, so this issue set is limited to that brief and verified current repository behavior.

Preserve the current uncommitted Phase 3 implementation, local premium sources, ignored outputs, package dependencies, and user-facing behavior except where a listed defect requires a correction. Keep the premium LimeZu catalog untouched. Do not claim native security or production readiness.

## Issues

- 0001: Safe no-art checkout and asset preparation behavior.
- 0002: Exclude animation-only frame IDs from customization choices.
- 0003: Palette labels and narrow-width usability.
- 0004: Search matching precision while retaining ranking behavior.
- 0005: Confirmed appearances across pack switches, deterministic defaults, cancel/reset.
- 0006: Unique resident spawn placement after map/geometry changes.
- 0007: Fail-fast native identity guards for standard Android/iOS commands.
- 0008: Current-facing docs and development command guidance.
- 0009: Narrow provider and Credits link error handling, if behavior remains accessible.

## Constraints

- Keep purchased LimeZu files outside the repository and public distribution status unchanged.
- Keep vault code, credentials, and secrets outside renderer/global UI/navigation/logs.
- Keep real credential persistence disabled until native encrypted storage and protected key access are verified.
- Do not remove files, assets, or dependencies without verified runtime/build/scope evidence.
- Avoid broad simulation/render scheduling changes and new architectural layers.

## Verification plan

- Add focused regression tests alongside deterministic logic fixes.
- Test missing-art behavior only in an isolated disposable fixture.
- Run full Jest, typecheck, both asset validators, and build-script syntax checks.
- Attempt evaluation APK build and device smoke only if the provisioned toolchain/device remains available.
- Record actual commands and results in the issue files and `docs/IMPLEMENTATION_STATUS.md`.
