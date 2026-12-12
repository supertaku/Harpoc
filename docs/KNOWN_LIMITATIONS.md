# Known limitations

Harpoc remains a visual prototype. It is not a password manager and is not ready for production.

## Product and data scope

- Only fictional, in-memory Residents are implemented. M9 search uses display-safe service/account labels and summons an existing Resident to an available map-defined plaza tile. It does not search authorized vault account metadata, open an Account, or retrieve a Credential.
- There is no vault, authentication flow, account or credential CRUD, database schema/repository, protected credential persistence, backup/recovery, or secret-bearing dialogue. Real credential persistence remains disabled until a native build verifies encrypted storage and protected key access.
- Identity-image/GIF import, protected media storage, badge rendering, family identity and overview, email identity, and SSO relationships are not implemented. These remain outside renderer state and navigation parameters.
- Appearance choices, scene position, and Resident state exist only in app memory. No account, vault, Family, Credential, or private media value enters the world renderer or simulation.

## Premium visual scope

- The locally integrated LimeZu subset has 93 semantic definitions and 92 unique processed PNGs: 10 exterior, 7 interior, 75 adult-character, and 1 environment-sheet definition. It includes one furnished shared-home scene, adult idle/walk animations in four directions, and one three-frame wall-candle loop in the Premium home.
- Child-character composition, separate tops/pants/shoes, additional adult actions, animated fountain/plants/lights, imported identity art, and the full original asset catalog are not enabled. The wall candle uses the exact selected sheet, nearest-neighbor sampling, and a bounded shared texture cache; playback pauses off-screen and when AppState is inactive, and reduced motion holds frame zero. Vault-lock suspension is unavailable because no vault/lock state exists yet. Family residences and family presentation are not implemented.
- Local source pack versions are unverified. The supplied license and official listings require attribution and restrict redistributing the assets. Public distribution of the dynamic selectable character catalog needs rights-holder clarification.
- `Harpoc Assets/` and `assets/generated/premium/` are ignored by `.gitignore`. The current checkout has Git metadata; local private-source and generated-image state is not part of the tracked application sources. No source archive, full source sheet, installer, or contact sheet belongs in a public repository or bundle.
- The accessible editor and assembled preview have code-level coverage for selectors/resolution, cache-key identity, and animation metadata, but React Native modal rendering, screen-reader behavior, pixel alignment, and touch ergonomics were not exercised on a device.

## Native, security, and performance verification

- The Phase 3 evaluation profile produced an isolated Android APK with UI captures on the authorized phone; see [Phase 3 implementation status](phase3/IMPLEMENTATION_STATUS.md). This checkout's generated, Git-ignored native Android project is evaluation-only, and the evaluation profile is not a production build. This remediation rebuilt and installed the APK; after the phone was unlocked, a fresh capture confirmed the neighborhood, Find overlay, and no matches for a one-letter `z` query. iOS evaluation builds are unsupported.
- Device evidence covers selected evaluation scenarios, not all gestures, accessibility states, visual states, or device conditions. Physical pinch, screen-reader traversal, visual treatment at other sizes, performance, production signing, SQLCipher runtime presence, and protected key access remain unverified.
- SQLCipher is configured, but its presence in a native binary and protected key access have not been verified. Cryptography, biometrics, background locking, and vault lifecycle security remain unverified and disabled.
- No measured device performance data is available. Texture-cache sizes and decoded-RGBA figures are estimates; GPU allocation, cache pressure, animation frame pacing, and resident-count performance remain unmeasured.
- The wall-candle frame timing, off-screen visibility policy, AppState/reduced-motion gates, and map/culling path have focused source-level tests. Playback timing and viewport-edge behavior still need a device check.
- The previous dependency audit recorded three moderate advisories through `expo → @expo/fingerprint → minimatch@10.2.6`; the proposed Expo SDK 52 downgrade conflicts with the selected SDK 58 baseline. No compatible safe remediation was verified in that audit.

See the [Phase 3 implementation status](phase3/IMPLEMENTATION_STATUS.md), [Phase 2 implementation status](phase2/IMPLEMENTATION_STATUS.md), [test report](TEST_REPORT.md), and [premium integration guide](PREMIUM_ASSET_INTEGRATION.md) for the evidence and commands.
