# Known limitations

Harpoc is an evaluation build. Use fictional details until the vault, key lifecycle, backup and release signing have undergone further review.

## Product and data scope

- The Android 12+ local vault has no cloud sync. A locked backup file is made only when someone asks for it, and it is only as strong as the master password. Nothing can recover logins after the app's storage is erased without a backup. Older Android versions have only a volatile preview.
- Every external fill needs a new Android verification. Apps can block autofill or use a separate login mechanism. Copying is the fallback, and the clipboard is cleared after about a minute while Harpoc's process is alive. See the [compatibility report](research/android-passwords.md).
- Imported art persists in the app's ordinary local files. Use non-sensitive images. Removing a photo hides it from the collection immediately. Harpoc keeps it while any saved resident uses it and removes unused files at the next unlock.
- Android 12+ autofill offers Harpoc on any screen that looks like a sign-in. A login is matched only to a remembered app with the same signing certificate, or a remembered https website reported by a browser on a fixed certificate list. Web pages inside other apps can be filled by hand but are never matched or remembered. One-time codes, cards, sign-up, password-change and ambiguous forms are left alone, as are notes and logins with a secret question.
- Early Android 14 (seen on the September 2023 build) won't open Harpoc's save screen over apps made for Android 14 or newer. Open Harpoc within two minutes and it asks there. Android also hides the short reminder unless Harpoc may send notifications. Newer Android versions still need checking on a real phone.
- Filling on websites hasn't been checked in a current Chrome on a real phone yet. Chrome fills through Harpoc only from version 135, after its own "Autofill using another service" setting is on. Other browsers have their own rules.
- On Android 14, the system may refuse to open Harpoc's save screen over apps built for Android 14. The typed login then waits in memory for up to two minutes and is offered when Harpoc is opened.

## Premium visual scope

- The private selection contains 641 definitions. Pocket offers 17 templates. Vehicles on streets are parked. Residents can briefly overlap or walk behind trees. The sanctuary groups residents using the same access rules as every other space.
- Reduced motion holds ambient animation still. Some devices may struggle with a dense crowd or many animated images.
- Local source pack versions are unverified. The supplied license and official listings require attribution and restrict redistributing the assets. Public distribution of the dynamic selectable character catalog needs rights-holder clarification.
- `Harpoc Assets/` and `assets/generated/premium/` are ignored by `.gitignore`. The current checkout has Git metadata; local private-source and generated-image state is not part of the tracked application sources. No source archive, full source sheet, installer, or contact sheet belongs in a public repository or bundle.
- The accessible editor and assembled preview have code-level coverage for selectors/resolution, cache-key identity, and animation metadata, and the Wardrobe preview was inspected on one Android phone. Screen-reader behavior and touch ergonomics need further evaluation.

## Native, security, and performance verification

- The Phase 3 evaluation profile produced an isolated Android APK with UI captures on the authorized phone; see [Phase 3 implementation status](phase3/IMPLEMENTATION_STATUS.md). This checkout's generated, Git-ignored native Android project is evaluation-only, and the evaluation profile is not a production build. This remediation rebuilt and installed the APK; after the phone was unlocked, a fresh capture confirmed the neighborhood, Find overlay, and no matches for a one-letter `z` query. iOS evaluation builds are unsupported.
- Device evidence covers selected evaluation scenarios, not all gestures, accessibility states, visual states, or device conditions. Physical pinch, screen-reader traversal, visual treatment at other sizes, sustained performance, and production signing remain unverified.
- The Android 14 emulator ran the native SQLCipher verification and device authentication tests. Other devices, OS versions, issuer changes and full data recovery need independent validation.
- See TEST_REPORT.md for short Android window timing and process memory samples. Sustained battery consumption, actual Skia animation frame rate, slow devices and physical multi-touch remain unverified.
- The wall-candle frame timing, off-screen visibility policy, AppState/reduced-motion gates, and map/culling path have focused source-level tests. Playback timing and viewport-edge behavior still need a device check.
- The previous dependency audit recorded three moderate advisories through `expo → @expo/fingerprint → minimatch@10.2.6`; the proposed Expo SDK 52 downgrade conflicts with the selected SDK 58 baseline. No compatible safe remediation was verified in that audit.

See the [Phase 3 implementation status](phase3/IMPLEMENTATION_STATUS.md), [Phase 2 implementation status](phase2/IMPLEMENTATION_STATUS.md), [test report](TEST_REPORT.md), and [premium integration guide](PREMIUM_ASSET_INTEGRATION.md) for the evidence and commands.
