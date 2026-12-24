# Implementation status

What is built, what was checked, and what is still open. The owner's Master Implementation Plan sets the scope. Longer notes for each older release were removed in the December 2026 clean-up and remain in Git history at `556fe00`.

**Today:** version 0.7.0 is an Android evaluation build with a working encrypted vault. It is not ready for real logins or a public launch.

## Clean-up after 0.7.0 — 2026-12-24

No feature, saved data format or visible wording changed. No new APK was published.

- Removed the first community town. It had not been reachable since the smaller places replaced it. Its maps, simulation, renderer and search went with it, along with other unused code, six unused pictures and the unused `expo-sensors` package.
- Split the largest files by purpose and moved repeated code into shared helpers. See [Architecture](ARCHITECTURE.md).
- Rewrote the documents in plain language and removed finished task notes.

| Check | Before | After |
| --- | --- | --- |
| Test suites | 56 | 34 |
| Tests passed | 521, 1 skipped | 330, 1 skipped |
| Android JavaScript bundle | 6.9 MB | 5.6 MB |

There are fewer tests because 22 suites covered only the removed town. They were in `tests/interaction`, `simulation`, `world` and `features/resident-search`, plus five from `renderer` and one each from `assets`, `features/customization` and `features/evaluation`. The skipped test needs permission to make symbolic links on Windows.

TypeScript, both artwork checks and all Kotlin rules passed: 57 website, 71 saved format, 22 master password, 47 sign-in form and 15 backup.

A lab build ran on a clean Android 14 emulator with made-up data. These worked: the guide and back button, vault setup, adding a login, dressing up, a note with a secret question, the warning for an unfinished question, all 17 place previews, building a place, deleting and restoring a login, leaving and returning, locking, a wrong and a right master password, and opening with the phone lock after a restart.

Not repeated for this clean-up: filling and saving in other apps, backup and restore, the Undo button, and the number and symbol pads shown on older Android.

## Plan milestones

| Milestone | State | What remains |
| --- | --- | --- |
| M0 Foundation | Done for Android evaluation | Production signing and iOS |
| M1 Artwork system | Done | Confirm pack versions and public rights |
| M2 Town and places | Done, as 17 separate places | More phones and screen sizes |
| M3 Characters walking about | Done | Long-run performance |
| M4 Animation and touch | Done | Screen reader checks |
| M5 Dressing up | Done, and saved | Accessibility checks |
| M6 Vault and unlocking | Built for Android 12+ | Outside review, more devices, owner's decision under [ADR 0001](adr/0001-fail-closed-vault-feasibility.md) |
| M7 Logins and notes | Done | — |
| M8 Own pictures and GIFs | Done | Pictures are not encrypted |
| M9 Search and calling over | Done | — |
| M10 Families and single sign-on | Not started | — |
| M11 Storage and upgrades | Done as one encrypted document | More upgrade tests on real phones |
| M12 Backup and restore | Done | Outside review |
| M13 Design and accessibility | Partly done | TalkBack, large text and touch checks |
| M14 Performance | Partly done | Longer tests on slower phones |
| M15 Artwork tools | Done | — |

## Waiting for a person

- Fill and save in a current Chrome on a real phone, and in real apps with test accounts.
- Try pinch, sounds, GIF pictures, TalkBack and large text on a real phone.
- Decide on an outside security review, a production signing key and real logins.
- Ask LimeZu about public distribution.

## Releases

All are ARM64, share one signing certificate and use the package `com.harpoc.app.uievaluation`. Each was checked with Android's build tools for its signature. Every APK is on the [releases page](https://github.com/supertaku/Harpoc/releases).

| Version | Date | Code | Size in bytes | SHA-256 |
| --- | --- | --- | ---: | --- |
| 0.7.0 | 2026-12-24 | 9 | 49,784,235 | `af88ab025c04bf0848572fade58a885870c1f9e37485914390d11ef4bab706bc` |
| 0.6.2 | 2026-12-21 | 8 | 38,103,109 | `99899e18fb8b7769a954cecd952eb84ac284b1ae8e1d97f41ba48e5cb87c1d68` |
| 0.6.1 | 2026-12-21 | 7 | 38,178,529 | `2ed574cc47dc5d34f9109e5c9e8d221b7d9c3ced234836cd83ff8a7c2132efe7` |
| 0.6.0 | 2026-12-21 | 6 | 38,175,653 | `f811a2a436b4be3172cfc9885fdf9ad6a1c2ba3090d229fde30431075dbd4686` |
| 0.5.0 | 2026-12-18 | 5 | 39,001,396 | `66aad1ca7739694ad7880b4a9806376bc05dceb5a30fa524fa16a21a613fd8ba` |
| 0.4.0 | 2026-12-18 | 4 | 65,683,625 | `9e67635a94742b9b5b9633d532b26f6679fabf0edbbdd22981cc9af972fea4bb` |
| 0.3.0 | 2026-12-18 | 3 | 62,711,811 | `9dd2549383d1d2fe699da7b2b63429636b69079da57bea96288226bf3c72036b` |
| 0.2.0 | 2026-12-17 | 2 | 60,298,890 | `e06df2acf49dc45690eced66cad4480b66aa956a5c81e69f2853d01a4d07108a` |

### 0.7.0

**Added:** filling in apps and websites, saving and updating logins, copying, a password maker, full editing, Recently deleted, backup and restore, saved format 2, a 12-character master password rule, six redesigned rooms, sounds, and the new Pip.

**Automatic checks:** 521 tests passed and 1 was skipped, in 56 suites. All Kotlin rules and artwork checks passed.

**Checked on an Android 14 emulator with the lab build:**

- Setup refused a weak password and a mismatch. Stopping the app during setup allowed setup again.
- Filling a test app, remembering the choice, saving a new login, updating one, search and copy worked. A reused password became its own login.
- Stopping the app at three moments during a save lost nothing. The vault also survived a sudden emulator shutdown.
- After the phone lock was removed and reset, the master password opened the vault, a new phone key was made, and filling and saving worked again.
- Backup, restore, changing the master password, Quiet Hours, and turning sounds and movement off worked.
- Opening three panels redrew the town 0 times.
- SQLCipher 4.22.0 reopened its data, refused a wrong key and a changed file, and left no plain text.

**Not checked:** websites in a current Chrome, because the emulator's version is too old. Also real social and banking apps, and other phone brands.

### Earlier versions

| Version | What it added | Evidence |
| --- | --- | --- |
| 0.6.2 | Pip's portrait on the launcher and startup screen | 399 tests. Updated from 0.6.0 on an emulator. |
| 0.6.1 | New master password dialog with an eye for each box | 399 tests. An older password still opened the vault after an upgrade. |
| 0.6.0 | First encrypted vault, autofill and Credential Manager, 17 places, deleting characters | 399 tests. Filled a test app after a restart. One-time code, sign-up and unclear forms were left alone. |
| 0.5.0 | Pip's guide, own pictures, five-minute return, fingerprint opening, first autofill | 380 tests. After 304 seconds away, the app locked. |
| 0.4.0 | Quiet Hours, lighting by the phone's clock, stickers | 370 tests |
| 0.3.0 | Sharper characters, groups, sounds, times of day | 364 tests |
| 0.2.0 | Symbol lock, notes, first public release | 343 tests |

Before 0.2.0, private builds on 12 and 13 December tried one large town with up to 120 made-up characters. That town is now removed.

### Performance samples

These are short samples of the removed large town on a Xiaomi 2311DRK48G with Android 16. They don't describe the current app: a 12-second sample drew 2,100 frames, half within 7 ms and 95% within 11 ms, and used about 495 MB of memory. No long or low-end test has been done.
