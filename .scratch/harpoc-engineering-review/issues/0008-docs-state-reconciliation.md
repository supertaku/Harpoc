# 0008 — Reconcile current-facing docs with verified Phase 3 state

Status: ready-for-human

## Scope

Bring README, ARCHITECTURE, KNOWN_LIMITATIONS and IMPLEMENTATION_STATUS in line with verified Phase 3 Git/native/device state. Preserve dated Phase 2 historical evidence. Consolidate usefully without deleting ADRs/security docs or creating duplicate status authority. Add concise DEVELOPMENT guidance if it clarifies command/profile confusion.

## Acceptance

- Current-facing statements distinguish current Git state, prepared checkout, native build/device evidence, and limitations.
- Historical Phase 2 reports remain intact and clearly dated/contextualized.
- No conflicting duplicate status table is introduced.
- Real credential persistence, production readiness, and secure native storage remain unclaimed.

## Validation

Cross-check docs against actual Git status, native project identity, local toolchain and device evidence available in this checkout.

## Implementation evidence

- README, ARCHITECTURE, KNOWN_LIMITATIONS, PREMIUM_ASSET_INTEGRATION, and IMPLEMENTATION_STATUS now distinguish Phase 3 evaluation APK/device evidence from production readiness and native security verification. Historical Phase 2 count/export evidence is explicitly identified as a snapshot.
- Added DEVELOPMENT.md for npm asset preparation/test behavior and Android/iOS build-profile guards. No ADR, security document, or dated Phase 2 evidence was removed.
- The current checkout is on `main` at the initial project-import commit. The native Android Gradle identity is `com.harpoc.app.uievaluation`; local JDK 17/SDK/APK exist. A fresh ADB server start failed in this shell; the parent agent is handling the elevated device smoke/recheck.
