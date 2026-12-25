# Development

Run every command from the project folder. Use Node 22.13 or newer.

## Everyday checks

```sh
npm install
npm start
npm run typecheck
npm test
npm run validate:assets
npm run validate:premium-assets
bash tests/evaluation/kotlin-tests.sh
```

`kotlin-tests.sh` checks the native rules: master password, website matching, saved format, same-login rule, sign-in forms and backup encryption. It uses the tools under `.tmp`. Two of the checks need Android's own JSON code, so name a running emulator with `HARPOC_SERIAL` and `HARPOC_ADB`.

The private LimeZu pictures are optional. Without them the app runs on plain backgrounds and the tests still pass. See [Artwork](ASSETS.md).

To check that the JavaScript bundles, without building an app:

```sh
npm run export:android -- --output-dir .tmp/export
```

`export:android:premium` and `export:android:placeholder` force one kind of artwork.

## Android builds

| Build | How | Package |
| --- | --- | --- |
| Evaluation | `npm run android:evaluation` | `com.harpoc.app.uievaluation` |
| Lab, for testing | the same, with `HARPOC_VAULT_TEST=1` | `com.harpoc.app.uievaluation.vaulttest` |
| Production | Not set up | `com.harpoc.app` |

The local `android/` folder belongs to the evaluation build and Git ignores it. `npm run android` stops when it finds that folder, and `npm run ios` stops when the evaluation profile is set, so one identity can't be built over another. Passing that check doesn't prove a project is ready for production. There is no iOS evaluation build.

Settings for `npm run android:evaluation`:

| Variable | Use |
| --- | --- |
| `HARPOC_JAVA_HOME`, `HARPOC_ANDROID_HOME` | Your JDK and Android SDK. Android Studio's own JDK 21 and SDK 37 work. Without them the script looks under `.tmp/phase3/toolchain`. |
| `HARPOC_VAULT_TEST=1` | Lab build. It keeps separate data, allows screenshots and adds a storage self-test. Use made-up logins only. |
| `HARPOC_ABI=x86_64` | Lab build only: runs directly on a PC emulator. Otherwise builds are ARM64. |
| `HARPOC_EVALUATION_TEST_INSTALL=1` | Separate test install for lock checks. Set it to `0` before a release. |
| `HARPOC_EVALUATION_FIXTURE` | `empty`, `small`, `normal` or `dense`. It only marks a build as an evaluation build and no longer changes the app. |

On Windows the script keeps paths short: it uses the `.tmp/g` Gradle cache when that exists, borrows a free drive letter during the build, and runs one worker. Both builds turn off backup and remove the internet and overlay permissions.

To publish a release, follow [the release steps](../.agents/skills/harpoc-publish-apk/SKILL.md). Rebuild with `HARPOC_VAULT_TEST=0` first.

## Checks on a device

Use a throwaway emulator and made-up logins. Never record or log what is typed into a password box. Don't change the password provider on someone's own phone.

### Vault and master password

1. Set up a new vault. Fewer than 12 characters, a common password and a mismatch must each keep Continue disabled.
2. Tap each eye. Only its own box may show, and both must hide when the box loses focus or the app is left.
3. Finish setup, lock, then open with the master password and with a fingerprint. A wrong master password must leave the vault locked.
4. Install over an older version and open the same vault, including one with an old, shorter master password.
5. Remove and reset the phone lock. Open with the master password, make the new phone key, then check filling again.
6. Stop the app during setup and during a save. Nothing may be lost.

### Autofill

`bash tests/evaluation/build-fixture.sh` builds a small [test sign-in app](../tests/evaluation/autofill-fixture), `com.harpoc.autofillfixture`. It shows only whether each box was filled. An extra called `mode` picks the form: `unhinted`, `username-only`, `password-only`, `phone`, `signup`, `ambiguous` or `otp`. Android 14 also shows a Credential Manager button.

1. Choose Harpoc in the emulator's password settings.
2. Fill the plain form. Cancel once and check that both boxes stay empty, then approve and look for "Both fields filled".
3. Check that `signup`, `ambiguous` and `otp` offer nothing.
4. Lock Harpoc, stop its process and try again. It must ask for a new check and must not open the town.
5. Delete the login or remove the app from it. It must no longer be the likely match.

Android may add a `passwordAuto` hint and ask for both boxes before either is tapped.

A pass with the test app says nothing about a real app. Before claiming that one works, test that exact version and sign-in method with a test account.

### Town

Open each panel. Add, edit, delete and undo a login. Walk over an edge, drag a character, pinch, and leave and return to the app. Try again with Android's "remove animations" on, with large text and with TalkBack.
