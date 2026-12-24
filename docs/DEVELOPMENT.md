# Development commands

Run project commands from the repository root. The maintained npm commands prepare the optional asset registry through lifecycle hooks; direct `npx expo ...` commands do not.

## Checks

```sh
npm run typecheck
npm test
npm run validate:assets
npm run validate:premium-assets
```

`npm test` runs `pretest`, which invokes Premium preparation in `auto` mode before Jest. With private LimeZu files absent, it creates a valid disabled optional-provider state and runs against the development packs. With a valid prepared local pack, `auto` validates and reuses it without rewriting the ignored Premium PNGs. `validate:premium-assets` checks whichever ready or disabled state was prepared. Premium source artwork under `Harpoc Assets/` and generated runtime images under `assets/generated/premium/` remain local and ignored.

## Native profiles

The local generated `android/` directory uses the evaluation application ID, app name, deep-link scheme, and disabled-backup configuration; Git ignores this directory. `npm run android` checks for the known evaluation identity first and stops before invoking Expo; this guard does not prove an arbitrary native project has production identity, and it does not regenerate, overwrite, or switch a project. Use the dedicated `npm run android:evaluation` command for the isolated Android APK. It validates the existing evaluation identity, uses the workspace JDK 17 and Android SDK on Windows, and selects Premium automatically only when private sources are available.

Run a production Android command only from a separately verified production native project; do not infer production readiness merely because the evaluation marker is absent, and do not switch this prepared native project in place. There is no isolated evaluation iOS profile; when `HARPOC_BUILD_PROFILE=evaluation` is set, `npm run ios` fails closed. A production iOS build requires its own correctly configured native project and Apple toolchain.

## Asset workflow

```sh
npm run prepare:premium-assets -- --mode=auto
npm run validate:assets
npm run validate:premium-assets
```

Use `--mode=premium` only when validating an explicit fresh preparation from the private source files; it regenerates the ignored Premium outputs. Prefer `auto` for normal tests and evaluation builds so an already-valid prepared pack stays untouched. `--mode=placeholder` deliberately disables Premium. Never run `npx expo` directly if the generated registry may be stale; use the npm wrapper or prepare the intended mode first.

On Windows, the evaluation builder accepts `HARPOC_JAVA_HOME` and `HARPOC_ANDROID_HOME` for an existing compatible JDK and Android SDK. Without overrides, it uses the original local tools under `.tmp/phase3/toolchain`. The Pocket build used Android Studio JBR 21, SDK 37, the local `.tmp/g` Gradle cache and `HARPOC_EVALUATION_FIXTURE=dense` for the separate town.

The launcher now shows **Harpoc**. The isolated package and scheme still identify evaluation builds. The builder writes launch resources into the release variant after checking native identity. On Windows it requests extracted ARM64 libraries for compatibility with Android images that translate ARM64 code.

### Android vault checks

Set `HARPOC_VAULT_TEST=1` for an isolated Android development package with ID `com.harpoc.app.uievaluation.vaulttest`. It uses the same storage and authentication code as the Android 12+ release. Its shell-only VaultCheckActivity probes a disposable database. Set `HARPOC_VAULT_TEST=0` and rebuild before publishing. The helper rejects a package mismatch. A laboratory install and the distributed APK have separate keys and data. Only use fictional values. Do not change the user's password provider during inspection.

### Master password checks

Run `bash tests/evaluation/kotlin-tests.sh` for the native rules that need no phone: master password, website matching, saved format, sign-in form matching and backup encryption.

1. Upgrade a disposable Android 12+ vault created with a fictional password that lacks a symbol. Verify the original password opens the same vault. Cancel once and check that the dialog reopens with a blank, masked field.
2. Start a fresh vault in an isolated emulator. Confirm that fewer than 12 characters, a common phrase and a mismatched confirmation keep Continue disabled.
3. Toggle each eye separately. Confirm the other field stays masked, the cursor stays in place and both fields hide on focus loss. Avoid screenshots, logging field contents or saving UI dumps with visible text.
4. Finish setup with system verification. Lock, reopen with the new password and test biometric unlock.

### Autofill checks

The [test app source](../tests/evaluation/autofill-fixture) uses two native EditText fields, no network permissions and a status line that reports whether each field is filled. To reproduce the test, use a separate Android application project with namespace and application ID `com.harpoc.autofillfixture`, compile SDK 34 or later and the supplied manifest and Java activity in its main source set. Install only on the test emulator. Keep the masked password input type. Android can add a second `passwordAuto` hint and request both fields before either is focused.

Start the fixture after linking it. Pick the resident, cancel and verify both fields stay empty. Approve the form with a fresh fingerprint and the correct character. Check for “Both fields filled”. Lock Harpoc, close its process and relaunch the linked client. Verify that the offer needs a new authentication and never unlocks the town. Test the Credential Manager button on Android 14+. Unlink and check a fresh request offers no login.

Use a disposable Android 12+ environment with a native test app containing focused, visible text fields with explicit username and password hints. Choose Harpoc in Android autofill settings and link a fictional login to the test package. Check cancellation, approval for each field, manual lock and background expiry. Never capture password values in test output. See [Android service authentication](https://developer.android.com/identity/autofill/autofill-services#auth) and [ephemeral results](https://developer.android.com/reference/android/view/autofill/AutofillManager#EXTRA_AUTHENTICATION_RESULT_EPHEMERAL_DATASET).

## Pip's art

Pip is modelled in code, so any pose can be made again. You need Blender 5.2 and Python with NumPy, SciPy and Pillow. `DIR` is an empty working folder; give Blender its full path.

1. Animated acts: `blender -b -P scripts/assets/pip-model.py -- clip idle,talk,hello DIR 640`, then `python scripts/assets/pip-sheets.py DIR`.
2. Still pictures: `blender -b -P scripts/assets/pip-model.py -- still logo,key,find,mobile,doze,guard,peek,hum DIR 1254`, then `python scripts/assets/pip-stills.py DIR`.
3. Town sprite: render the `town` clip, then `python scripts/assets/pip-town.py DIR`.
4. Launcher icons: `node scripts/assets/pip-sprites.cjs`.

Poses and timing live in `scripts/assets/pip_acts.py`. If an act's frame count or view changes, update `src/features/pocket/PipActor.tsx` and `PipAct` in `PipView.kt` to match.
