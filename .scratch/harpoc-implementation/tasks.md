# Harpoc implementation task map

Snapshot: 2026-12-12. The user-provided Master Implementation Plan remains the scope source. This local map summarizes current milestone state; [IMPLEMENTATION_STATUS.md](../../docs/IMPLEMENTATION_STATUS.md) records implementation evidence. Keep issue tracking local as described by [issue-tracker.md](../../docs/agents/issue-tracker.md).

Create a numbered issue file under `.scratch/harpoc-implementation/issues/` for each bounded task before handing it to an agent. Use a canonical `Status:` label from `docs/agents/triage-labels.md`. Do not create external issues or pull requests unless requested.

| Milestone | Current state | Next work and dependency |
| --- | --- | --- |
| M0 Foundation | IN_PROGRESS | Verify Skia/gesture/native dependency compatibility on Android and iOS when native build tools or a device are available. Keep vault writes disabled before the security gate passes. |
| M1 Asset system | PARTIAL | Generated animation and customization placeholder coverage are implemented through 0008 and 0013; preserve the semantic provider contract. |
| M2 Community map | PARTIAL | Issues 0001–0004, 0014–0015, and 0021 have implementation/review handoffs. Map-referenced tile/object texture loading is implemented. Production map authoring and native rendering/gesture validation remain. Keep M2 secret-free; M3-A uses the existing `WorldMap` contract. |
| M3 Resident simulation | PARTIAL | Issues 0005–0007 have implementation handoffs for navigation, deterministic simulation, and community integration. Device frame pacing and large-vault performance remain unmeasured. |
| M4 Animation and interaction | PARTIAL | Issues 0008–0011 have implementation handoffs for directional playback, renderer integration, selection/drag rules, and gesture integration. Native gesture/accessibility validation remains. |
| M5 Customization | PARTIAL | Issues 0012–0013 and 0020 have implementation/review handoffs for the in-memory Appearance resolver/editor, generated placeholder options, and active texture retention. Persistence remains gated on verified storage. |
| M6 Vault and authentication | BLOCKED | Resolve and verify native encrypted storage, cryptography, protected key access, and fail-closed behavior before enabling real credentials. |
| M7 Credential management | NOT_STARTED | Build account/credential flows only after M6; use fictional data until its security acceptance criteria pass. |
| M8 Identity media | NOT_STARTED | Add safe image/GIF import, validation, protected references, and badges after storage/security contracts exist. |
| M9 Search and summoning | PARTIAL — fictional prototype slice implemented | Issues 0017–0019 and 0022–0024 implement fictional display-label search, map-derived plaza selection, renderer-time atomic relocation, acknowledged command state, deferred focus, and pending-summon/late-drag protection. This does not implement authorized vault metadata search, account opening, credential retrieval, or full M9. Full M9 depends on M6/M7. |
| M10 Families and auth relationships | NOT_STARTED | Model explicit family membership, email identities, authentication methods, and SSO relationships after domain contracts are agreed. |
| M11 Database and reliability | BLOCKED | Define the physical encrypted schema, repositories, migration and recovery handling after M6 native security is verified. See `docs/DATABASE_SCHEMA.md` for planned entities only. |
| M12 Backup and recovery | BLOCKED | Implement encrypted, authenticated export/restore after the vault key lifecycle and M11 persistence are verified. |
| M13 UI/UX and accessibility | PARTIAL | Accessible resident shortcuts, selected-state labels, selection announcements, community interaction, and a fictional search overlay are implemented. Authorized account journeys, reduced-motion support, and broader component/device validation remain. |
| M14 Performance | PARTIAL | Measure named Android/iOS devices at the planned resident counts after native builds and simulation exist. Current cache limits are groundwork, not benchmark results. |
| M15 Asset readiness | PARTIAL | Issue 0016 has an implementation handoff for the local validator over checked-in development manifests and texture references; Tiled map loading is implemented. Asset version migration, licensing records, premium asset inspection, and production bundle tooling remain. Premium integration remains deferred. |
| D1 Premium assets | DEFERRED | Begin only after the user provides purchased assets and license details. Follow `docs/PREMIUM_ASSET_INTEGRATION.md`; do not infer missing content. |
| Final review | COMPLETE — prototype scope only | GPT-6.2 Sol High completed an independent review after issue 0024 and found no remaining code defects. This is not native or production readiness. The implementation parent runtime was GPT-6, while the plan specified GPT-6 Luna. |

## Completed implementation handoffs

Issues 0007–0024 have implementation evidence recorded in their issue files and `docs/IMPLEMENTATION_STATUS.md`. Issues 0017–0024 are `ready-for-human`; this summary does not imply native-device verification or production readiness.

| Issue | Implemented handoff |
| --- | --- |
| 0007 | M3-C fictional community simulation integration. |
| 0008 | M4-A directional animation playback and generated placeholder catalog. |
| 0009 | M4-B resident animation renderer integration. |
| 0010 | M4-C pure resident selection and drag/drop rules. |
| 0011 | M4-D resident gesture integration and accessible focus shortcuts. |
| 0012 | M5-A Appearance contract, resolution, and compatible composition. |
| 0013 | M5-B accessible in-memory customization and generated placeholder options. |
| 0014 | M2-C1 renderer composition, draw ordering, badges, and batched transforms. |
| 0015 | M2-C2 renderer-safe resident projection and bounded camera focus. |
| 0016 | M15-A local development-manifest and texture-path validation command. |
| 0017 | M9-A fictional Resident display-label search. |
| 0018 | M9-B map-derived available plaza position selection. |
| 0019 | M9-C fictional search and summoning screen integration; status `ready-for-human`. |
| 0020 | M5-C active Appearance image retention outside the bounded reuse cache. |
| 0021 | M2-D active map-referenced tile/object texture loading and fallback aliases. |
| 0022 | M9-E atomic renderer-time summon position selection and application. |
| 0023 | M9-F acknowledged command lifecycle, remount safety, and deferred viewport focus. |
| 0024 | M9-G reject late drag position commands while summoning and disable search during drag. |

## M9 fictional prototype slice

Issues [0017](issues/0017-m9-fictional-resident-search.md) and [0018](issues/0018-m9-plaza-summon-position.md) provide pure modules consumed by issue [0019](issues/0019-m9-search-and-summon-demo-integration.md). Issues [0022](issues/0022-m9-atomic-summon-command.md), [0023](issues/0023-m9-command-lifecycle-tests.md), and [0024](issues/0024-m9-reject-late-drag-command.md) correct atomic application and acknowledgement, remount/focus lifecycle, and the pending-summon/late-drag race. Every issue 0017–0024 is `ready-for-human`. Search remains limited to fictional in-memory display labels, and commands carry only Resident IDs, request IDs, and positions. The existing map defines the walkable `Central plaza`; the selector uses this map geometry. No account opening or credential retrieval is implemented. Full M9 depends on M6/M7.

Focused issue test counts overlap; see [TEST_REPORT.md](../../docs/TEST_REPORT.md) for the final full run, typecheck, asset validation, Hermes export, warnings, and verification limits. The final GPT-6.2 Sol High review after issue 0024 found no remaining code defects. React Native modal, touch, and screen-reader behavior remains source/device-unverified because there is no component test harness or native device check.

## Open dependencies

| Issue | Scope | Order |
| --- | --- | --- |
| M6 / M7 | Native encrypted storage and protected key access; account/credential features | Required before authorized account search/opening or credential retrieval. Real credential persistence stays disabled until native verification passes. |
| M8, M10–M12 | Identity media, family/auth relationships, database/migrations, and encrypted backup/recovery | Remain unimplemented; M11/M12 depend on verified native security and key lifecycle. |
| M13–M15 | Reduced-motion/accessibility validation, device benchmarks, asset migration/licensing and production bundle workflow | Continue after native build/device and supplied asset/license prerequisites are available. |
| D1 premium assets | User-supplied purchased LimeZu archives and license details | Deferred until the user supplies the files and terms; follow `docs/PREMIUM_ASSET_INTEGRATION.md`. |

## Work ordering

1. Issues 0014 → 0015 complete the M2 renderer/focus remediation; M3-A precedes M3-B, and M3-C follows M2-C and M3-B. Keep 0009 animation renderer work and 0011 gesture integration behind 0014–0015 to avoid renderer/app file conflicts.
2. M4-A animation playback/catalog can proceed independently of M3-C; M4-B follows both M3-C and M4-A. M4-C can proceed once M3-A/B contracts stabilize; M4-D follows M3-C and M4-C.
3. M5-A can be implemented against the current M1 asset contract; M5-B waits for M4-D and M5-A. All in-memory sample residents and appearances must be fictional.
4. Issues 0007–0016 have implementation handoffs recorded. For new work, complete the developer phase one issue at a time, then have test-engineer run focused tests, tech-lead review completed slices, and document-writer update implementation evidence. Developers must not run tests.
5. Keep M6, M11, and M12 blocked until native crypto, SQLCipher, and key lifecycle evidence is available. Advance unrelated visual work with fictional data.
6. The integrated verification and independent review are complete for the current prototype slice; update evidence after any new implementation.
7. Issues 0017 and 0018 may be developed in parallel because they own separate pure modules. Execute 0019 only after both are integrated; keep its screen work in `app/index.tsx` isolated from other screen changes. The issue-owned tests and documentation follow the required test-engineer and document-writer phases.
8. The renderer work completed in order 0020 → 0021 → 0022, followed by 0023's command acknowledgement/deferred-focus seam and 0024's pending-summon/late-drag guard. Keep modal, touch, and screen-reader claims limited to source review until a component-test harness or device validation is available.
