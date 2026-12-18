# Known limitations

Harpoc remains a visual prototype. It is not a password manager and is not ready for production.

## Product and data scope

- Pocket residents hold fictional logins and notes for an unlocked session. Locking clears changes, including app links. Process termination loses them immediately. A background visit shorter than five minutes can preserve the session.
- The public code, symbol sequence and biometric prompt control access to this prototype. Real credential persistence remains disabled until a native development build verifies encrypted storage and protected key access. There is no recovery, backup, Family or SSO support.
- Imported art persists in the app's ordinary local files. Use non-sensitive images. Removing a photo hides it from the collection immediately. Harpoc cleans up the underlying file on the next unlock to keep existing residents intact during the current visit.
- Android 12+ autofill requires explicit app linking, a matching package and signing certificate, and a supported visible field. Browser pages, WebViews, ambiguous fields, notes and question-protected records are excluded. A linked portrait reflects the appearance at linking time. Relink after styling to refresh it.

## Premium visual scope

- The private selection contains 355 definitions. Pocket includes thirteen spaces and a separate large town with one shared interior. Vehicles on streets are parked. Residents can briefly overlap or walk behind trees. The sanctuary groups residents using the same access rules as every other space.
- Reduced motion holds ambient animation still. Some devices may struggle with a dense crowd or many animated images.
- Local source pack versions are unverified. The supplied license and official listings require attribution and restrict redistributing the assets. Public distribution of the dynamic selectable character catalog needs rights-holder clarification.
- `Harpoc Assets/` and `assets/generated/premium/` are ignored by `.gitignore`. The current checkout has Git metadata; local private-source and generated-image state is not part of the tracked application sources. No source archive, full source sheet, installer, or contact sheet belongs in a public repository or bundle.
- The accessible editor and assembled preview have code-level coverage for selectors/resolution, cache-key identity, and animation metadata, and the Wardrobe preview was inspected on one Android phone. Screen-reader behavior and touch ergonomics need further evaluation.

## Native, security, and performance verification

- The Phase 3 evaluation profile produced an isolated Android APK with UI captures on the authorized phone; see [Phase 3 implementation status](phase3/IMPLEMENTATION_STATUS.md). This checkout's generated, Git-ignored native Android project is evaluation-only, and the evaluation profile is not a production build. This remediation rebuilt and installed the APK; after the phone was unlocked, a fresh capture confirmed the neighborhood, Find overlay, and no matches for a one-letter `z` query. iOS evaluation builds are unsupported.
- Device evidence covers selected evaluation scenarios, not all gestures, accessibility states, visual states, or device conditions. Physical pinch, screen-reader traversal, visual treatment at other sizes, sustained performance, production signing, SQLCipher runtime presence, and protected key access remain unverified.
- SQLCipher is configured. Runtime cipher availability and protected key access have not been verified. The screen lock has no vault key to protect.
- See TEST_REPORT.md for short Android window timing and process memory samples. Sustained battery consumption, actual Skia animation frame rate, slow devices and physical multi-touch remain unverified.
- The wall-candle frame timing, off-screen visibility policy, AppState/reduced-motion gates, and map/culling path have focused source-level tests. Playback timing and viewport-edge behavior still need a device check.
- The previous dependency audit recorded three moderate advisories through `expo → @expo/fingerprint → minimatch@10.2.6`; the proposed Expo SDK 52 downgrade conflicts with the selected SDK 58 baseline. No compatible safe remediation was verified in that audit.

See the [Phase 3 implementation status](phase3/IMPLEMENTATION_STATUS.md), [Phase 2 implementation status](phase2/IMPLEMENTATION_STATUS.md), [test report](TEST_REPORT.md), and [premium integration guide](PREMIUM_ASSET_INTEGRATION.md) for the evidence and commands.
