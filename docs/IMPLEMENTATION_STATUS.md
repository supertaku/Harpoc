# Implementation status

What is built, what was checked, and what is still open. The owner's Master Implementation Plan sets the scope. Longer notes for each older release were removed in the December 2026 clean-up and remain in Git history at `556fe00`.

**Today:** version 0.13.0 is out. Harpoc is an Android app with a working encrypted vault. What hasn't been checked is in [Known limitations](KNOWN_LIMITATIONS.md).

## Version 0.13.0 — 2026-12-27

- **New arrivals is Pip's lab.** Logins brought in from another app used to fill ten screens when there were 110 of them. Now they wait on one map, half as wide again as the screen and just as much taller, with room for 120. It has a hall with doors, a chemistry room, a scanning room, a control centre, servers, a greenhouse, a robot workshop, a lobby and a street in front. Everyone from the same app stands together on the same colour. They stay where they are and only breathe, read, scroll and look around. More than 120 open a second page.
- **They keep the red cap until you dress them up.** Opening a login doesn't change its outfit any more. The NEW tag is gone, because everybody in the lab is new.
- **Every place has a door in the lab,** with a small picture of that place, its name and how many are free there. Hold somebody and drag them to a door. A larger picture shows where they are going. They take over the spot of a free character there, and everything that one was doing. If nobody is free, the shutter is down and Pip says it is full. A new place gets a door by itself, and the last door builds one.
- **Seven places at most,** one for each door. Towns that had more keep them.
- **Move to another place** is a button on every character. It shows how many are free in each place, and can be undone.
- **An exit door in every place.** Drop somebody there and they wait at the door while Pip asks. Say yes, and the door opens and they walk out. A free character takes their spot. This replaces the doors that appeared at the bottom while carrying somebody.
- **Everyone stays on the paths.** In the market, the library, the meadow and two other places, some path lines nearly touched without meeting, so people cut straight through stalls and desks. Now lines that nearly touch are joined.
- **Pip shows newcomers around.** The first visit has five short steps, each pointing at what it is about. After that Pip stands on the platform in the hall and says what to do next. How do I…? has one more lesson, "How do I sort my new logins?", so there are 14.

**Checks:** TypeScript passed. All 972 app tests passed, 1 was skipped, with new ones for the lab in `tests/features/lab.test.ts`. The LimeZu check passed with 846 definitions. With 110 made-up logins in the browser preview: the guide, dragging to a door, a full place, undo, building from the lab, the exit door in the lab and at Home, Move to…, the limit, the lesson, the empty lab and the end of an import. On an Android 14 test phone (an emulator) with a separate copy of the app: it was installed over an older copy and kept that one's logins. A file with 110 made-up logins was brought in through Android's file picker and then deleted from there. The guide, dressing somebody up, dragging them to Downtown, Move to… the café, and the exit door in the lab and in the café all worked. Everything was still there after closing and unlocking again. With 112 people the lab drew about a third fewer frames than Home there (79 to 93 in six seconds against 125 to 149), and its slowest frames took longer. That phone has no graphics chip, so it is slow everywhere. The speed on a real phone hasn't been measured. The finished release was also installed over 0.10.0 on that phone and opened its logins. There the import of 110, a door, the exit door and a restart worked. That was a private copy with one instruction changed, because the emulator calculates it wrong.

**The saved format is the same as in 0.12.0.** `vaultDocument.ts` didn't change. Opening a 0.13.0 backup in 0.12.0 hasn't been tried.

## Version 0.12.0 — 2026-12-27

Six of the owner's seven changes, and the ones they added later.

- **One menu button in the corner,** with Pip's face on it, instead of the bar at the bottom. Tap it and Town, My logins and Add swing out in a half circle. Or hold it, slide to one and let go; a small tip says so until it was done once. Town shows all your places. It is there only while the whole map is on screen. "Find a login" is gone, because My logins has the same search. My logins has a row of icons at its bottom that never scrolls away: select several, password check-up, recently deleted when there is something in it, and add.
- **Lessons and the welcome show today's app.** They play Harpoc's own screens, so they always have its buttons. They now start from Pip's face in the corner, and their made-up people have logos and short names too.
- **Anime effects** from [Sakuga VFX](https://github.com/finktheartist/sakuga-vfx) (MIT), redrawn in Harpoc's colours: the menu opening, picking from it, button presses, footsteps, arrivals, every switch, and lines around Pip when he shouts. Off with Movement.
- **App and Site** are two buttons side by side that stay put. What is added goes below them and wraps to a new line. A website is typed right under them.
- **53 logos.** Popular apps and Philippine banks are recognised by name, short names such as "fb", "ig" and "yt" too. In town they show only the logo, no name. Logins that still had the icon Harpoc once guessed get theirs once, and a chosen icon is never replaced. WorkSched has a plain calendar for now, because no official logo was found.

- **Every place fits one screen.** All 17 were redrawn with their own floor plan, twelve spots, walking paths and shared scenes. A login stays at its spot with its icon above, and a short name when the icon isn't a logo people know. Doors at the edges lead to other places. On a phone longer than the picture, the floor and grass go on past its top and bottom.
- **Filling in asks nothing.** Pip says hello at the top of the screen, so Android's fingerprint check at the bottom doesn't cover him. Right after it, he fills in the login for that app or website. A list comes only when there are several accounts, none yet, or the suggestion is tapped again in the same boxes within two minutes. That second tap did nothing in 0.11.2, because Android allowed a suggestion only one use. See [Filling in passwords](AUTOFILL.md#when-harpoc-offers).
- **One account, one login.** The same username in the same app or website can't be saved twice any more. Harpoc offers to update or open the one that is there.
- **Calmer buttons and boxes** all over the app. The rules are in [Look and feel](ASSETS.md#look-and-feel). They follow what [Material Design](https://developer.android.com/develop/ui/compose/components/button), [Apple](https://developer.apple.com/design/human-interface-guidelines/buttons), [Baymard](https://baymard.com/blog/mobile-forms-avoid-inline-labels) and Nielsen Norman Group ([icons](https://www.nngroup.com/articles/icon-usability/), [boxes](https://www.nngroup.com/articles/form-design-placeholders/), [hiding rare choices](https://www.nngroup.com/articles/progressive-disclosure/)) recommend.
- **New login is guided.** The first box is ready to type in, Next leads to the following one, connecting an app leads on to the username, and Save login lights up when enough is there. "Where do you use it?" comes once there is a name. Add has three parts: Login, Note and Many at once. More characters and new places are under Places.
- **New places start with the useful ones:** Office for work, Downtown for banks, Café for social media, Cozy home for everything else. Move to… can build a place as well. Films, email and bills now go home by themselves, and Pip offers a missing place wherever you add a login, not only at Home.
- **A suggestion older than three minutes says so.** Android keeps it on the keyboard, but Harpoc stops using it after that. Before, the tap did nothing.
- **Coming back to Harpoc draws every picture again.** Once on the emulator, icons were empty and the town was dark after a quick trip to the home screen. It couldn't be repeated, so this is a safety net.
- **Settings has real switches,** and the outfit editor ends in "Looks good!" instead of a bare tick.
- **Where do you use it?** New login has this right under the name. When an installed app sounds like the name, one tap connects it. Other apps and websites can be chosen too. It can stay empty, and nothing is connected without a tap.
- **How do I…? went from 53 questions to 13.** Only what is hard to find or do is left, on one page without folded groups. The "?" button stays on My logins, New login and Many at once.
- **Pip says hello** once in town and points to How do I…?.
- **New arrivals.** Everyone brought in from another app or from notes waits in this one place, in the same yellow suit and red cap with a NEW tag. Each one changes into their own clothes the first time they are opened. Before, they were spread over up to seven places in random clothes. Twelve fit on one page, in even rows.
- **Harpoc ID.** A card on a strap, to swing, throw and turn over. It shows your name, how many places, passwords and notes you have, and how many days Pip has kept them safe. The number goes up at midnight. The card is only for looking. Pip asks for the name once, in the welcome or in town, and it can stay empty. It is in Settings, where the name can be changed too. With Movement off it hangs still and a tap turns it over.

**The saved format got one new part,** `owner`: the start date and the name. Older logins and backups open as before. Harpoc 0.11.2 and older can't open what 0.12.0 has saved, so a backup made now needs 0.12.0.

**Checks:** TypeScript passed. 927 app tests passed and 1 was skipped, in 53 suites. Both artwork checks passed. Kotlin rules on Android 14: 115 saved format, 57 website, 47 sign-in form, 22 master password, 15 backup, 11 same login.

On the Android 14 emulator, with made-up logins:

- **Older data stayed.** The new version was installed over the previous one several times. The logins were still there and everyone had a spot.
- **A first login from nothing.** Welcome, master password, fingerprint, then New login opened by itself. Typing "Sunny" offered the installed Sunny Café, and one tap connected it.
- **Filling in.** Pip's hello was above Android's fingerprint window. One finger later both boxes were filled, without a question. With two accounts he asked which one. A second tap on the suggestion opened "Not that one?". A suggestion older than three minutes got its explanation.
- **Connecting leads on.** Tapping the suggested app, picking one from the list and typing a website each brought the username box into view with the keyboard open.
- **Saving from another app,** and Android 14's own sign-in window with two accounts, both worked.
- **17 logins added by hand** went to Home, Office, Downtown and Café. Four pasted from notes went to New arrivals in the yellow suit with a NEW tag.
- **The menu.** Tapping Pip's face and holding and sliding both worked. He was gone on every page and back on the map. With the keyboard open, App, Site and the website box stayed in view.
- **Harpoc ID.** Pip asked for the name in the welcome and, with older logins, once in town. The name box stayed clear of the keyboard. The card swung, turned over and could be dragged and thrown. Android's back went to Settings, and the name was still there after an update.
- **Two mistakes only a phone showed,** both fixed. The first test build crashed when the card opened: movement and drawing run in a JavaScript world of their own, which doesn't get a name used only as a default in a function's first line. `tests/features/drawing-thread.test.ts` now looks for this in every file, and found a second place in Pip's menu. And the lesson about adding a login opened the phone's own keyboard over itself.
- **Every page was looked at** with movement off, and the four main places, a lesson and filling in with movement on as well.
- **The release itself was installed over the published 0.10.0.** Both logins opened, and the card counted from the day Harpoc was first installed. 0.11.2 saves in the same format as 0.10.0.

The release is for ARM phones, and this emulator translates it. There it crashed within seconds, every time, because the translation gets one ARM instruction wrong (`ucvtf` with 64 places), and Hermes uses that one for `Math.random`. A small program with only that instruction gives 9.2 × 10¹⁸ there instead of 0.5. A copy of the release with those 8 bytes written another way ran without a crash. The card in motion and the lesson were checked with that copy. The published app has the original engine.

Not tried on a real phone. Websites in Chrome were not tried again.

## Version 0.11.2 — 2026-12-25

- **The owl on every home screen.** A Xiaomi phone with Android 17 still drew the capybara. The installed file was right, every icon in it is the owl, and Android's own App info page showed the owl. Only the home screen app kept an old picture. Renaming the picture in 0.9.0 didn't help, so the start button itself has a new name now, `.Owl`.
- **Harpoc no longer calls itself a test version** on the welcome, while bringing passwords in, in the README or in the release notes. Releases are now normal ones, named `v0.11.2` without "evaluation".
- The app keeps its Android name, `com.harpoc.app.uievaluation`. Changing it would make a second app without the saved logins.

**Checks:** TypeScript and 774 app tests passed. On the Android 14 emulator, the release APK was installed over 0.11.1. It opened from the new start button, the app list showed one Harpoc with the owl, and the saved login was still there. The welcome and the screen for bringing passwords in no longer show the phrase. Not seen yet on the Xiaomi home screen.

## Version 0.11.1 — 2026-12-25

- **After a shout, Pip keeps watching.** He looks through his magnifying glass instead of going straight back to hugging his book. After Cancel he hugs it, as before.

**Checks:** TypeScript and 774 app tests passed. On the Android 14 emulator, he did it after the first and third wrong finger on the lock screen, and after a wrong master password. While he fills in a login, Android's own fingerprint window covers him, so nobody sees him shout there. 0.11.0 has that too. The release APK was installed over 0.11.0: the saved login was still there and he did it there too. Not tried on a real phone.

## Version 0.11.0 — 2026-12-25

Pip's six rare moments, drawn in Blender at last. The words, triggers and rules are in [Artwork](ASSETS.md#rare-moments).

- **Writing** replaces the two envelopes when he fills a login, both from the keyboard's suggestion and from Android 14's sign-in button. The real boxes light up as he writes.
- **Angry** replaces the startled Pip for "WHO ARE YOU!?", on the lock screen and on Android's own screens. Cancel stays calm.
- **Juggling** after a password is copied, and "Phew. Gone." only when Harpoc really saw its own copy leave the clipboard.
- **Packed suitcase** when the last backup is over 14 days old and something changed since. "Now I can unpack." after a new one.
- **Nightcap** once a night between 11 pm and 4 am.
- **Dizzy** after ten quick taps on the lock screen. The giggle at seven stays.

**Fixed:** signing in through Android 14's own sign-in window. After the phone lock check, Harpoc closed its screen twice and crashed, so the login picked next was never filled in. 0.10.0 has the same code.

**Build script:** a build on a PC that had built Harpoc before also packed old pictures the app no longer uses. The script now clears Gradle's two picture folders before each build.

The saved format and backups did not change.

**Checks:** TypeScript passed. 774 app tests passed and 1 was skipped, in 47 suites. Both artwork checks passed. Kotlin rules on Android 14: 95 saved format, 57 website, 47 sign-in form, 22 master password, 15 backup, 11 same login. On the Android 14 emulator, each of the six moments played at the right time and stayed away at the wrong one: no second nightcap the same night, no juggling for a username, no shouting after Cancel, no "Now I can unpack." after an early backup. Filling worked with movement on, and at once with movement off. In Quiet Hours he whispers "...who are you?". After the crash fix, two sign-ins through Android 14's own sign-in window ran without a crash. With movement off the test app received the login at once, and with movement on Pip wrote it in first. Normal filling still worked on that version. The release APK was installed over 0.7.0 on that emulator: the vault opened, a login saved in 0.7.0 was still there, and Angry Pip and the juggling played. Not tried on a real phone.

## Version 0.10.0 — 2026-12-25

- **"They're different" is remembered.** Keep both, a new button under Twins in the check-up, and the same answer while bringing a list in all stop Harpoc from asking about those logins again.
- **An eye beside each login** in the list shows its password before it moves in. One at a time, and it hides when you leave Harpoc.
- The check-up no longer offers to make logins one when they have more passwords than one login can keep.

Old logins and backups open as before. A backup made after someone used "They're different" can't be opened by 0.9.0.

**Checks:** TypeScript passed. 735 app tests passed and 1 was skipped, in 45 suites. Both artwork checks passed. Kotlin rules on Android 14: 95 saved format, 57 website, 47 sign-in form, 22 master password, 15 backup, 11 same login. On the Android 14 emulator, installed over an older test version: the answer was remembered after a restart when given in the check-up, by hand, in a pasted list and on the Android save screen. The eye showed one password at a time and hid when leaving Harpoc. None of the pasted passwords appeared in the phone log. The released APK was installed over 0.9.0: the login, its password and the master password were kept, and both features worked. Not tried on a real phone.

## Version 0.9.0 — 2026-12-25

A polish release from two reviews of 0.8.0. The saved format stays at version 3, so 0.8.0 backups open.

**Added**

- **Paste my notes.** Three lines for each login: name, username, password. Harpoc reads common words such as "Password:", list marks and missing empty lines, shows what it couldn't read, and compares everyone with the logins already here.
- **One rule for "is this the same login?"** in `src/features/demo/same.ts` and `SameLogin.kt`, with shared examples in `tests/same-login`. Saving a login that is already here asks "Wait… twins?!". The check-up can make twins one.
- **I have a backup** on the first lock screen, so a new phone needs no setup first.
- **WHO ARE YOU!?** after a wrong finger, face or master password. Pressing Cancel stays calm.
- **Sounds on vibrate,** a setting that starts turned off. Sounds now follow the media volume, small ones are louder, and Settings says why Harpoc is quiet.
- Search by website or app, five more help topics, "Press back again to lock", and a question before typed text is lost.

**Fixed**

- Two websites with one name could become one login, and one login could be saved twice.
- A login without a username typed the words "No username" into sign-in boxes.
- A list with more passwords for one login than Harpoc keeps would have dropped the oldest. They now move in as separate logins.
- After bringing logins in, Harpoc advised deleting the notes or file without naming the logins that stayed behind.
- Leaving Harpoc during a goodbye cancelled the deletion.
- Characters walked sideways in several activities, and could walk while still lying down.
- The new icon has a new file name inside the app, because some phones kept showing an older picture.

**Decided**

- **No AI model on the phone.** Most help questions that found nothing simply had no topic. Suggested models would add tens to hundreds of megabytes to a 43 MB app. Think again only if people still can't find answers.
- **New Pip drawings waited for Blender.** They came in 0.11.0.

**Checks**

| Check | Result |
| --- | --- |
| TypeScript | Passed |
| App tests | 721 passed, 1 skipped, in 45 suites |
| Artwork | Both checks passed, 788 definitions |
| Kotlin rules, run on Android 14 | 84 saved format, 57 website, 47 sign-in form, 22 master password, 15 backup, 11 same login |

One test makes 150 random lists and checks that every password ends up in Harpoc or is named as left behind, and that two websites never become one login. It found a gap that the examples written by hand had missed.

**Worked in a lab build** on an Android 14 emulator, with made-up logins: pasting messy notes, repeats and changed passwords, a password file with three passwords for one login, twins, a backup restored from the first screen after a wrong password, a wrong master password, a wrong phone PIN while filling, filling with and without a username, saving a new and a changed login from another app, sounds in every ringer mode, search by website, deleting and undoing, two backs to lock, dragging a character, and watching eight places move. One independent review read the changes, and its findings were fixed.

**The release APK itself** was installed over 0.8.0 on the emulator. The old login, its password and the old master password still worked. A backup made in 0.8.0 then opened on a new install from "I have a backup".

**Not checked:** a real phone, whether sounds are pleasant to hear, a wrong finger on a real sensor, Chrome, TalkBack, large text, and password files made by the real apps.

## Version 0.8.0 — 2026-12-25

The owner's enhancement plan, steps A to F. The saved format moved to version 3; versions 1 and 2 still open.

**Added**

- **All 17 places redrawn**, each with its own zones, day and night light, and things to do: slides, swings, picnics, dinner tables, beds, fishing, basketball, meetings, a piano and more. The layouts are in `src/features/pocket/maps/`.
- **Characters use them** and share wordless moments such as a missed high five or an umbrella in the rain. Choices are random and never use a login, note or badge.
- **A new place comes with free characters**, as many as its activities need.
- **Bring passwords in** from Google or Bitwarden. The file is read on the phone, repeats are left out, and Harpoc offers to delete the file afterwards.
- **How do I…?** One searchable page of questions with playable demos made from the real screens. The welcome uses them too.
- **Safety:** password check-up, practising the master password, a reminder sheet to print, taking logins out, a choice of when Harpoc locks, and a report without private details.
- **The app starts empty.** The made-up logins are only in `tests/helpers`.

**Fixed during the emulator review**

- In long panels, everything below a certain height could be seen but not tapped. Reanimated's `entering` kept the panel's first size. `Arrive` replaces it, and a test guards the rule.
- The town redrew every small picture at every step. Each strip is now drawn once and moved. See the numbers below.
- The call-over pad kept Android drawing 60 times a second behind an open panel.
- Building a second Meadow was refused. It is now called Meadow 2.
- After a phone restart or an app update, Harpoc could say that filling was not set up when it was. Android answers "no" until its filling service has loaded, so Harpoc now loads it first. The wrong message was seen twice in the lab build and not since the change, but that exact state could not be recreated to prove the fix.
- With another password app chosen, Android 14 could offer to save Harpoc's master password in that app, even though the box was marked as not fillable. This was also in 0.7.0. The box now has no fill type, so Android skips it.
- The printed reminder sheet ran onto a second page. Long place names were cut off on signposts. A backup without notes said "and 0 notes".

**Checks**

| Check | Result |
| --- | --- |
| TypeScript | Passed |
| App tests | 632 passed, 1 skipped, in 40 suites. The skipped one needs permission to make symbolic links on Windows |
| Artwork | Both checks passed, 788 definitions |
| Kotlin rules, run on Android 14 | 84 saved format, 57 website, 47 sign-in form, 22 master password, 15 backup |

Speed on the emulator, in a town with 15 characters:

| | Before | After |
| --- | ---: | ---: |
| Late frames | 55% | about 1% |
| Middle frame time | 34 ms | 23 ms |
| Main thread use | 78% | 27% |
| Frames drawn in 4 s behind an open panel | about 240 | 2 |

**Worked in a lab build** on a clean Android 14 emulator, with made-up logins: the welcome and its demos, setup, bringing in a password file and deleting it, all 17 places, searching, copying, the check-up, a note with a secret question, dressing up, dragging a character to the bin, deleting, a backup and restore with a wrong and then the right password, taking logins out, practising the master password, the reminder sheet, filling both boxes in another app and remembering that app, lock timing, How do I…? with its search, and turning movement off.

**The release APK itself** was installed over 0.7.0 on the emulator. The old login and its password were still there, and the old master password opened it. A new install starts with free characters and no logins. With another password app chosen, Android no longer asked it about the master password.

**Not checked:** a real phone, Chrome, saving a login from another app, TalkBack, large text, and password files made by the real apps. The import tests use made-up files in each app's layout. The three people who should try it without help have not done so yet.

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
- Try pinch, GIF pictures, TalkBack and large text on a real phone.
- On a real phone: can you hear taps, saves and Pip's hoot? Does a wrong finger make Pip shout, and does Cancel stay calm? Does the owl icon show on the Xiaomi home screen after updating to 0.11.2?
- Decide on an outside security review and a private signing key.
- Ask LimeZu about public distribution.

## Promo film — 2026-12-25

- [`docs/media/harpoc-promo.mp4`](media/harpoc-promo.mp4): 50 seconds, 1920×1080, 60 frames a second, 9.7 MB, with sound. GitHub downloads videos instead of playing them, so the README shows a silent 13-second preview, [`harpoc-preview.webp`](media/harpoc-preview.webp), that links to the film.
- Pip hands passwords to the characters, fills one in, guards the door and welcomes everyone home. The town, the characters, Pip and the New login screen are Harpoc's own. The email sign-in page is drawn for the film.
- Checked: both tracks last 50.0 seconds, there are no black, frozen or silent gaps, loudness is -14 LUFS, and every spoken line was checked in the finished picture. The sound was measured, not listened to.

## Releases

All are ARM64, share one signing certificate and use the package `com.harpoc.app.uievaluation`. Each was checked with Android's build tools for its signature. Every APK is on the [releases page](https://github.com/supertaku/Harpoc/releases).

| Version | Date | Code | Size in bytes | SHA-256 |
| --- | --- | --- | ---: | --- |
| 0.13.0 | 2026-12-27 | 17 | 48,135,302 | `0f8c90201b9c836d5252767e6490998c282bfd06ed751f8e99feb99a9678e1d0` |
| 0.12.0 | 2026-12-27 | 16 | 47,953,939 | `c968a5e4235aa64384c134d457b2a5043b96e8c7ce97d35d8cdeb6db0450e127` |
| 0.11.2 | 2026-12-25 | 15 | 46,585,175 | `1a9a325eebbd313ea443a4ac94b11a10e2df637378efbae5255fee240f865385` |
| 0.11.1 | 2026-12-25 | 14 | 46,585,359 | `ebf41bc5429e411a696e55cd64f5437c98c64eb0d96737a28b37a4ed637d85e7` |
| 0.11.0 | 2026-12-25 | 13 | 46,585,355 | `555cfb69c3ff39e52d0fdf69b8234af1c333062c04771e6b89719481c1beb098` |
| 0.10.0 | 2026-12-25 | 12 | 43,617,600 | `56f8be94a114a5578812f529ed26c845093d8245eac6adcb1432c7e967e32817` |
| 0.9.0 | 2026-12-25 | 11 | 43,610,984 | `27ea0ee806433bda5ae3bb629f59ad8580b4aca1f2c76a2de6857f43d0044355` |
| 0.8.0 | 2026-12-25 | 10 | 43,317,298 | `aea857d84403e4df6ef3ab1ab3906828ab460be3741d2b42c98b82895b64f59e` |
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
