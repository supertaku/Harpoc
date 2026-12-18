<a href="https://github.com/supertaku/Harpoc/releases/download/v0.5.0-evaluation.1/Harpoc-v0.5.0-evaluation.1-arm64.apk"><img src="assets/pocket/pip-key.png" alt="Download Harpoc for Android" width="108" align="right"></a>

# [⬇ Download Harpoc APK](https://github.com/supertaku/Harpoc/releases/download/v0.5.0-evaluation.1/Harpoc-v0.5.0-evaluation.1-arm64.apk)

**Android 7+ · ARM64 · v0.5.0**<br>
**Passcode `0109`** · [Release notes and checksum](https://github.com/supertaku/Harpoc/releases/tag/v0.5.0-evaluation.1)

Harpoc turns each login or note into a character you can dress up and find in a little pixel town.

**Use made-up details only.** This prerelease keeps logins, notes, outfits and app links in memory. Locking, closing the process or spending five minutes away clears them. Imported artwork and preferences stay on the device. Real vault storage remains disabled.

## Meet Inspector Pip

Pip introduces the town on first launch. Tap the book on the lock screen to replay the tour. On first use enter `0109`. Tap Pip in town to choose biometrics or add a symbol sequence. Biometric mode goes straight to the system prompt on the next unlock. The public code cannot bypass it.

- Tap **+** or a passerby to give a character a password or a note. **Customize** opens clothing, faces and badges. A question is optional. Three wrong answers send the resident away for a minute.
- Tap a badge to browse [bank and wallet icons](assets/pocket/badges/README.md), apps, symbols and your own pictures. Pick a category, crop a photo or add an animated GIF. Imported images are reusable after locking. They are stored as ordinary local app files, so choose non-sensitive images. You can move them between categories or remove them. A face doubles as its own badge on the map.
- Search by name, email or space. Pick a result to summon its resident. The eye reveals a password or note for 12 seconds. Leaving hides it immediately.
- Open **Spaces** to visit **Deepest secrets**, a moonlit sanctuary with reflecting pools. Like the other twelve spaces it groups characters visually and has no extra security. Look for Inspector Pip, a puppy and a cat or bird in each neighborhood.

## Android autofill

On Android 12 or newer, tap Pip → **Open Android autofill settings** and choose Harpoc. Open a login, tap **Link app** and verify the app name and package. In the linked app, tap a username or password field and select the resident. Approve each field separately. Return to Harpoc within five minutes to keep the session.

Only explicitly linked native apps with supported sign-in hints are eligible. Browser pages, WebViews, notes and logins with a reveal question are excluded. Harpoc checks the app signature and requests an [ephemeral Android dataset](https://developer.android.com/reference/android/view/autofill/AutofillManager#EXTRA_AUTHENTICATION_RESULT_EPHEMERAL_DATASET) after confirmation. It does not save credentials entered in other apps.

## Quiet Hours

**Lighting is automatic.** Harpoc uses the phone's local time for morning (05:00), afternoon (12:00), sunset (17:00) and evening (19:00). Settings previews return to the local lighting after 18 seconds. No location access is needed.

Tap the **moon beside the lock** for silent taps, slower walks and a gentler arrival. Tap Pip → **Daily schedule** to choose start and end times in 15-minute steps. The schedule starts off. The suggested hours run from 22:00 to 07:00 local time. A manual change lasts until the next scheduled change. Pip puts on headphones and real-world lighting continues.

Use **Account marker** in the badge editor to distinguish repeated services with a symbol and color. Try the two Gmail residents. Markers appear above residents, in search and on the card. Like other evaluation edits they clear on lock. Turning off login badges also hides markers on the map.

## Pocket spaces

The thirteen communities follow the phone clock. Pinch to zoom, then pan past an edge and hold to travel. Lift or pull back to cancel. Drag a resident past an edge to move them. Everyday shows all accounts, six at a time. Tap Pip for settings, artwork credits and the separate full town. The supplied private artwork powers animated doors, local wildlife, conversations and passersby. Without the pack, the controls remain available on a plain background.

## Current state

- Expo SDK 58 and React Native app shell with Expo Router.
- Tiled community with bounded pan/pinch, pathfinding, fictional resident movement, animation, selection, and drag/drop.
- Manifest-based providers, semantic asset registry, category fallbacks, two generated development packs, and an optional local LimeZu pack.
- Skia Atlas rendering with manifest frames, anchors, character layer order, offsets, and map-referenced tile/object textures.
- A 30×48 premium community map and 14×12 furnished shared-home scene, with doorway navigation and a three-frame wall-candle loop when the LimeZu pack is ready.
- An in-memory character studio with an assembled directional idle/walk preview, reduced-motion support, and adult skin, eyes, hair, full-outfit, and selected accessory options. Appearance persistence is not implemented.
- M9 remains partial. Pocket search, summoning, questions and reveals run only against fictional in-memory records. Full M9 depends on M6/M7.
- Real credential persistence remains disabled pending native encrypted-storage and protected-key verification. No protected media storage, family sharing or SSO is implemented.
- Earlier evaluation builds were tested on an authorized Android phone. See the implementation status for the checks performed on this release. The local generated `android/` directory is ignored by Git and evaluation-only; this is not a production Android build, and iOS evaluation builds are unsupported.

See [implementation status](docs/IMPLEMENTATION_STATUS.md), the [Phase 3 status](docs/phase3/IMPLEMENTATION_STATUS.md), the [Phase 2 status](docs/phase2/IMPLEMENTATION_STATUS.md), [test report](docs/TEST_REPORT.md), [architecture](docs/ARCHITECTURE.md), and [known limitations](docs/KNOWN_LIMITATIONS.md).

## Development

Dependencies are installed in this workspace. Use these project scripts:

```sh
npm start
npm run typecheck
npm test
npm run validate:assets
```

When the private LimeZu sources are present and Premium mode has been prepared, also run `npm run validate:premium-assets`.

See [development commands and build profiles](docs/DEVELOPMENT.md) before running native builds. In this checkout, use `npm run android:evaluation` for the isolated Android evaluation APK; default Android and evaluation iOS commands fail closed on the evaluation-only native identity.

## Asset development

`placeholder` and synthetic `alternate` contain generated development artwork. When its private local inputs are available, the LimeZu integration prepares a selected 16×16 subset from the supplied Exteriors and Interiors files: 355 semantic definitions. On a fresh checkout without those ignored inputs, automatic preparation disables the optional Premium provider and keeps the development app and tests usable. The animated wall candle is limited to the Premium shared home. The extracted pack versions are unverified. Original purchased files under `Harpoc Assets/` and generated premium images under `assets/generated/premium/` are excluded by `.gitignore`; see the asset integration and current implementation status for local-state details.

To build explicit JavaScript exports:

```sh
npm run export:android:placeholder -- --output-dir .tmp/phase2/export-placeholder
npm run export:android:premium -- --output-dir .tmp/phase2/export-premium
```

`auto` mode chooses the premium pack when the private source directory is available and generates a disabled premium registry otherwise. Premium mode fails when required source files are absent. Direct `npx expo ...` commands bypass npm lifecycle hooks; the standard npm `start`, `android`, `ios`, export, and `test` flows prepare assets automatically. Do not publish selected artwork or a public source archive until the catalog distribution terms are clarified.

The manifest contract and integration limits are documented in [ASSET_MANIFEST_SPEC.md](docs/ASSET_MANIFEST_SPEC.md) and [PREMIUM_ASSET_INTEGRATION.md](docs/PREMIUM_ASSET_INTEGRATION.md). The app-accessible credits list LimeZu and the official Exteriors/Interiors pages.

## Security

The renderer and prototype do not handle credentials. Real credential persistence must remain disabled until native encrypted storage and protected key access are verified. Read [SECURITY_DESIGN.md](docs/SECURITY_DESIGN.md) before implementing vault behavior.
