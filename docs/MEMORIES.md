# Project memories

What the owner has decided or asked for, so anyone working on Harpoc can pick it up. Update this file whenever something here changes. This repository is public, so names of other accounts, employers and addresses stay out.

## How the owner likes to work

- **Polish until it feels premium.** A review doesn't stop at the first pass. Making something that exists better needs no permission. Anything additional needs a yes first. *Why: a premium feel, without surprise features.* (2026-12-25)
- **Test on the emulator** and send a few screenshots along the way. No phone is connected by USB. (2026-12-25)
- **Finish all editing first, build last.** No builds in between while changes are still coming. Type checks and app tests are fine. (2026-12-26)
- **Few agents.** Use several only when really necessary.
- **Ask before publishing.** Pushing and publishing were approved for 0.8.0, 0.9.0, 0.10.0, 0.11.0, 0.11.1, 0.11.2, 0.12.0 and 0.13.0. Ask again for later releases.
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
- **How do I…? is only for things that are hard to find or do.** 14 questions stay. Don't add one for something a labelled button already says. (2026-12-27)
- **Logins brought in wait in one lab,** New arrivals, with room for 120. It is a bit bigger than the screen and looks like a real lab with different rooms, never monotonous. Logins of the same app stand together. Nobody walks about there. (2026-12-27)
- **People dress their own newcomers.** Opening one never changes its outfit. Then they drag it to a door, which shows the map of that place. (2026-12-27)
- **A login that moves in replaces a free character** and does what that one did. Nobody free means the place is full. A town has at most 7 places for now, one for each door in the lab. Every character has a button to move to another place. (2026-12-27)
- **Every place has an exit door.** Drop somebody there, a warning comes first, then they walk out. (2026-12-27)
- **Pip guides a first visit to the lab,** keeps giving tips there, and has a lesson about it in How do I…?. (2026-12-27)
- **Every place fits one screen** with 12 spots that never move, so a login is seen at first glance by its icon. Office is for work, Downtown for banks, Café for social media and Cozy home for everything else. (2026-12-26)
- **Every place looks and moves like a real one.** Each has its own floor plan, walking paths and shared scenes, never one grid with other furniture. The cosy, lively feel stays. (2026-12-26)
- **An app or website is connected only by a tap,** never by its name alone. (2026-12-26)
- **Filling in asks nothing.** Pip's first message is at the top, so the fingerprint screen doesn't cover it. Right after the fingerprint he fills in the login. One account in one app is one login, as in the real world. (2026-12-26)
- **One menu button at the bottom right, with Pip's face on it.** Tap it for Town, My logins and Add in a half circle, or hold it and slide to one. It is there only while the whole map is on screen, never over another page. (2026-12-27)
- **The demos in How do I…? and the welcome match the app.** After a screen changes, go through them too. (2026-12-27)
- **Only the box for a username in New login.** No row of emails from other logins below it. (2026-12-27)
- **Logos, not names, in town.** A well-known app or bank shows only its logo above the character's head, so the town doesn't look cluttered. (2026-12-27)
- **My logins has icons at the bottom, as other apps do,** for selecting several, the check-up and adding. "Bring many at once" is only under Add. (2026-12-27)
- **Buttons stay where they are.** App and Site never move. What is added goes below them and wraps to a new line. (2026-12-27)
- **Anime effects all over the app,** from [Sakuga VFX](https://github.com/finktheartist/sakuga-vfx), switches included. (2026-12-27)
- **Neither over- nor under-designed.** Words on a button where words are clearer, an icon where everyone knows it. One example inside a box instead of extra text around it. Saving a password should feel natural and guide the eye, and so should the rest of the app. (2026-12-26)
- **A Harpoc ID on a lanyard.** Only the card on its page, with no other text or settings, and nothing on it can be edited. The days follow the real clock, the ring goes through a real slot, and it makes no sounds. Pip asks for the name in the welcome, and it can be skipped. (2026-12-27)
- **Pip shouts "WHO ARE YOU!?"** when a fingerprint, face or master password is wrong. Keep that funny tone for new moments, and never shout at someone who only pressed Cancel. (2026-12-25)
- **Pip has six rare moments:** writing while he fills in a login, angry, juggling a copied password, on a packed suitcase, in a nightcap, and dizzy. The owner chose all six and saw a still of each before they were animated. See [Artwork](ASSETS.md#rare-moments). (2026-12-25)

## For later

One change the owner asked about and hasn't approved for the app yet. Ask before starting:

- **New artwork in Blender** for characters and places, in HD with new animations. Start with a small trial.

## Emulator notes

- The Android 14 emulator lives in the ignored `.tmp/emulator` folder (`sdk` and `avd`; phone name `harpoc`, port 5580). Start it with `ANDROID_AVD_HOME` and `ANDROID_USER_HOME` set to `avd`, `ANDROID_SDK_ROOT` set to `sdk`, and `-gpu host -feature -Vulkan -no-snapshot`. Add `-no-audio` unless sounds are being checked.
- After Harpoc's protected screens or pop-up windows, screenshots can freeze or turn black for every app. That is the emulator, not Harpoc. `uiautomator dump` still shows the right text, and a restart fixes it. If pictures are black or garbled from the start, use `-gpu swiftshader_indirect` instead of `-gpu host`. It is slower but always right. It may restart by itself when tests and compilers run at the same time.
- Lab build: `HARPOC_VAULT_TEST=1 HARPOC_ABI=x86_64 npm run android:evaluation`, about 5 to 7 minutes. For a release build, leave those two out and set `HARPOC_EVALUATION_TEST_INSTALL=0`. See [Development](DEVELOPMENT.md).
- The build tools are in `.tmp/phase3/toolchain`, so `HARPOC_JAVA_HOME` and `HARPOC_ANDROID_HOME` stay unset. A failed build leaves the old APK in place, so check that it finished.
- **No `.tmp/emulator` or `.tmp/phase3/toolchain` on this PC?** Use the Android SDK from Android Studio (`%LOCALAPPDATA%\Android\Sdk`) for `HARPOC_ANDROID_HOME`, and the Java 17 that Gradle downloaded into `.tmp/g/jdks` for `HARPOC_JAVA_HOME`. Make a separate test phone from the Android 14 system image. A phone the owner already set up has its own PIN and isn't for tests.
- **The ARM release crashes within seconds on an x86 emulator.** That is the emulator: it calculates one ARM instruction wrong (`ucvtf` with 64 places), and Hermes uses it for `Math.random`. To try a release there, change those 8 bytes in a private copy of `libhermesvm.so` (`ucvtf d0, x8, #64; fadd d0, d0, d1` becomes `lsr x8, x8, #1; ucvtf d0, x8, #63`), then pack, align and sign it with the debug key. Never publish that copy.
- A browser preview hides some crashes. Always open new pages with movement or drawing in a test build on the emulator.
- The town never stands still, so `uiautomator dump` fails there. With Android's three animation scales at 0 it works, also in the release, which blocks screenshots.
- An emulator with a window shares the PC's clipboard and puts its own label on whatever Harpoc copied. Harpoc then no longer sees its own copy, so it neither clears it nor says "Phew. Gone." Start with `-no-window` to test copying.
- Android turns photos black while its fingerprint or PIN window is open. `adb emu screenrecord screenshot <file.png>` takes the photo from outside, so it still works. `adb emu finger touch 1` is the finger that was added in Android's settings, and any other number is a stranger.
- After starting, wait until the phone is calm (`cat /proc/loadavg` below about 5). Before that, Android may say "Harpoc isn't responding" and typed text goes into the wrong window.
- For moments that depend on time, turn off automatic time and use `adb shell date` as root: 11 pm for the nightcap, 15 days later for the suitcase.
- An emulator needs about 4 GB of memory. Don't run it next to a build on a PC with 16 GB or less.
