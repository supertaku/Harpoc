# Project memories

What the owner has decided or asked for, so anyone working on Harpoc can pick it up. Update this file whenever something here changes. This repository is public, so names of other accounts, employers and addresses stay out.

## How the owner likes to work

- **Polish until it feels premium.** A review doesn't stop at the first pass. Making something that exists better needs no permission. Anything additional needs a yes first. *Why: a premium feel, without surprise features.* (2026-12-25)
- **Test on the emulator** and send a few screenshots along the way. No phone is connected by USB. (2026-12-25)
- **Few agents.** Use several only when really necessary.
- **Ask before publishing.** Pushing and publishing were approved for 0.8.0, 0.9.0, 0.10.0, 0.11.0, 0.11.1 and 0.11.2. Ask again for later releases.
- **The APK comes from the [releases page](https://github.com/supertaku/Harpoc/releases).** The owner shares it with friends before Google Play.
- **Commits to this repository use the name `supertaku`.** Check `git log -1 --format='%an %cn'` before pushing. Published history has not been rewritten, and that needs the owner's clear yes.
- **Keep the `.tmp` folder.** It holds the emulator and build tools.
- **Show a still of each new Pip drawing first,** then animate it after a yes. (2026-12-25)
- **Promo videos feel like the app:** professional, cute and warm, with Pip talking to the characters as he gives them passwords to keep. Show Harpoc as ready for real use, and keep the repository's address out of the picture. (2026-12-25)

## What the app must do

- **Never call Harpoc a test version** or say it isn't for real use, in the app, the README or the release notes. (2026-12-25)
- **Start empty,** with no made-up logins.
- **Stay quiet on vibrate** unless the person turns on "Sounds on vibrate". (2026-12-25)
- **Take logins pasted from a notes app,** three lines each, and notice the ones already here. (2026-12-25)
- **Never ask twice about two logins** someone said are different, and let people see each password in a list before it moves in. (2026-12-25)
- **Pip shouts "WHO ARE YOU!?"** when a fingerprint, face or master password is wrong. Keep that funny tone for new moments, and never shout at someone who only pressed Cancel. (2026-12-25)
- **Pip has six rare moments:** writing while he fills in a login, angry, juggling a copied password, on a packed suitcase, in a nightcap, and dizzy. The owner chose all six and saw a still of each before they were animated. See [Artwork](ASSETS.md#rare-moments). (2026-12-25)

## For later

Nothing is waiting. The six Pip drawings that waited for Blender are done.

## Emulator notes

- The Android 14 emulator lives in the ignored `.tmp/emulator` folder (`sdk` and `avd`; phone name `harpoc`, port 5580). Start it with `ANDROID_AVD_HOME` and `ANDROID_USER_HOME` set to `avd`, `ANDROID_SDK_ROOT` set to `sdk`, and `-gpu host -feature -Vulkan -no-snapshot`. Add `-no-audio` unless sounds are being checked.
- After Harpoc's protected screens or pop-up windows, screenshots can freeze or turn black for every app. That is the emulator, not Harpoc. `uiautomator dump` still shows the right text, and a restart fixes it. If pictures are black or garbled from the start, use `-gpu swiftshader_indirect` instead of `-gpu host`. It is slower but always right. It may restart by itself when tests and compilers run at the same time.
- Lab build: `HARPOC_VAULT_TEST=1 HARPOC_ABI=x86_64 npm run android:evaluation`, about 5 to 7 minutes. For a release build, leave those two out and set `HARPOC_EVALUATION_TEST_INSTALL=0`. See [Development](DEVELOPMENT.md).
- The build tools are in `.tmp/phase3/toolchain`, so `HARPOC_JAVA_HOME` and `HARPOC_ANDROID_HOME` stay unset. A failed build leaves the old APK in place, so check that it finished.
- **No `.tmp/emulator` or `.tmp/phase3/toolchain` on this PC?** Use the Android SDK from Android Studio (`%LOCALAPPDATA%\Android\Sdk`) for `HARPOC_ANDROID_HOME`, and the Java 17 that Gradle downloaded into `.tmp/g/jdks` for `HARPOC_JAVA_HOME`. Make a separate test phone from the Android 14 system image. A phone the owner already set up has its own PIN and isn't for tests.
- An emulator with a window shares the PC's clipboard and puts its own label on whatever Harpoc copied. Harpoc then no longer sees its own copy, so it neither clears it nor says "Phew. Gone." Start with `-no-window` to test copying.
- Android turns photos black while its fingerprint or PIN window is open. `adb emu screenrecord screenshot <file.png>` takes the photo from outside, so it still works. `adb emu finger touch 1` is the finger that was added in Android's settings, and any other number is a stranger.
- After starting, wait until the phone is calm (`cat /proc/loadavg` below about 5). Before that, Android may say "Harpoc isn't responding" and typed text goes into the wrong window.
- For moments that depend on time, turn off automatic time and use `adb shell date` as root: 11 pm for the nightcap, 15 days later for the suitcase.
- An emulator needs about 4 GB of memory. Don't run it next to a build on a PC with 16 GB or less.
