# Project memories

What the owner has decided or asked for, so anyone working on Harpoc can pick it up. Update this file whenever something here changes. This repository is public, so names of other accounts, employers and addresses stay out.

## How the owner likes to work

- **Polish until it feels premium.** A review doesn't stop at the first pass. Making something that exists better needs no permission. Anything additional needs a yes first. *Why: a premium feel, without surprise features.* (2026-12-25)
- **Test on the emulator** and send a few screenshots along the way. No phone is connected by USB. (2026-12-25)
- **Few agents.** Use several only when really necessary.
- **Ask before publishing.** Pushing and publishing were approved for 0.8.0, 0.9.0 and 0.10.0. Ask again for later releases.
- **The APK comes from the [releases page](https://github.com/supertaku/Harpoc/releases).** The owner shares it with friends before Google Play.
- **Commits to this repository use the name `supertaku`.** Check `git log -1 --format='%an %cn'` before pushing. Published history has not been rewritten, and that needs the owner's clear yes.
- **Keep the `.tmp` folder.** It holds the emulator and build tools.

## What the app must do

- **Start empty,** with no made-up logins.
- **Stay quiet on vibrate** unless the person turns on "Sounds on vibrate". (2026-12-25)
- **Take logins pasted from a notes app,** three lines each, and notice the ones already here. (2026-12-25)
- **Never ask twice about two logins** someone said are different, and let people see each password in a list before it moves in. (2026-12-25)
- **Pip shouts "WHO ARE YOU!?"** when a fingerprint, face or master password is wrong. Keep that funny tone for new moments, and never shout at someone who only pressed Cancel. (2026-12-25)

## For later

Pip is made from a Blender model, and Blender isn't installed yet. When it is, or when Pip comes up, remind the owner about these. The words are ready in [Artwork](ASSETS.md#drawings-still-to-make).

- **Pip writing** while he fills in a password in another app. It would replace the two sealed envelopes that travel to the boxes now. (asked 2026-12-25)
- A truly angry Pip for "WHO ARE YOU!?"
- Pip juggling a copied password like a hot potato
- Pip on a packed suitcase when a backup is overdue
- Pip in a nightcap late at night
- A dizzy Pip after many taps

## Emulator notes

- The Android 14 emulator lives in the ignored `.tmp/emulator` folder (`sdk` and `avd`; phone name `harpoc`, port 5580). Start it with `ANDROID_AVD_HOME` and `ANDROID_USER_HOME` set to `avd`, `ANDROID_SDK_ROOT` set to `sdk`, and `-gpu host -feature -Vulkan -no-snapshot`. Add `-no-audio` unless sounds are being checked.
- After Harpoc's protected screens or pop-up windows, screenshots can freeze or turn black for every app. That is the emulator, not Harpoc. `uiautomator dump` still shows the right text, and a restart fixes it. If pictures are black or garbled from the start, use `-gpu swiftshader_indirect` instead of `-gpu host`. It is slower but always right. It may restart by itself when tests and compilers run at the same time.
- Lab build: `HARPOC_VAULT_TEST=1 HARPOC_ABI=x86_64 npm run android:evaluation`, about 5 to 7 minutes. For a release build, leave those two out and set `HARPOC_EVALUATION_TEST_INSTALL=0`. See [Development](DEVELOPMENT.md).
- The build tools are in `.tmp/phase3/toolchain`, so `HARPOC_JAVA_HOME` and `HARPOC_ANDROID_HOME` stay unset. A failed build leaves the old APK in place, so check that it finished.
