# Architecture

Harpoc is one Android app with no server and no internet permission. It has three parts:

| Part | Where | What it does |
| --- | --- | --- |
| **Town** | `src/features/pocket`, `src/engine`, `src/ui` | Draws places and characters, and shows every screen. |
| **Session** | `src/features/demo` | Holds the open vault in memory and applies every change to it. |
| **Native module** | `modules/harpoc-feedback/android` | Encrypted storage, keys, filling, saving, backup, clipboard and sounds, in Kotlin. |

It is built with Expo SDK 58, React Native 0.88, React 19.3, Expo Router, Skia 2.14, Reanimated 4.7, Gesture Handler 3.3 and TypeScript 6 in strict mode. `package.json` and `app.json` have the exact versions.

## The rule that shapes everything

Drawing code never sees secrets. The renderer gets a character's id, name, look and position. Passwords, notes, answers and keys stay out of the town, shared UI state, navigation parameters and logs. A screen asks the session for one secret, shows it for a short time, then forgets it.

## From opening the app to the town

1. `app/index.tsx` shows `Gate`.
2. `Gate.tsx` owns locking. It picks how to open, asks Android to check the person, creates the `DemoSession`, and closes it on lock.
   - **Android 12 or newer:** the native vault, opened with the phone's lock or the master password.
   - **Older Android, evaluation build only:** a preview that keeps nothing. It opens with the public code `0109`, then an optional symbol sequence or fingerprint.
3. `LockScreen.tsx` is only the picture in front. It has no access to the session.
4. `Home.tsx` runs the town once the vault is open. It decides which place, page and panel is showing.

Leaving the app starts a window of five minutes, one minute or no time at all, as chosen in Settings. Coming back sooner keeps the vault open. `returnWindow.ts` compares clock times on return because Android can pause timers. The native side reads the same choice, keeps its own limit and wipes the key. When Harpoc itself opens another screen, such as the file picker, the limit is five minutes (`VaultAccess.errand`). Locking by hand closes both at once.

## Main modules

### Session (`src/features/demo`)

| File | Job |
| --- | --- |
| `vaultDocument.ts` | The saved format: its types, checks and upgrades from versions 1 and 2. |
| `session.ts` | Every change to logins, notes, characters and places. Each change goes through one `commit` that checks and saves the whole document before memory changes. |
| `autofill.ts` | The typed bridge to the native module. |
| `symbolLock.ts` | The symbol sequence for the older-Android preview. Three misses mean a 60-second wait. |
| `returnWindow.ts` | How long Harpoc stays open after leaving it. |
| `checkup.ts` | Which passwords are used twice, easy to guess or old. |

### Bringing logins in (`src/features/import`)

| File | Job |
| --- | --- |
| `table.ts` | Reads a password file exactly as written. |
| `logins.ts` | Matches columns, tidies names and websites, and says which two logins are the same account. |
| `arrange.ts` | Sends every newcomer to New arrivals, in the same outfit, and finds each an icon. |
| `apps.ts` | The steps for getting a file out of each app. |
| `BringIn.tsx`, `Parade.tsx` | The screens. The file's contents live only while they are open. |

### Town (`src/features/pocket`)

| Files | Job |
| --- | --- |
| `PocketWorld`, `screen`, `Walker`, `Passing`, `Wanderers`, `EdgeTravel`, `Exits` | One place as big as the screen: zooming, walking, carrying someone and leaving through a door. |
| `maps/` | One file for each place: its floor plan, twelve spots, walking paths and shared scenes. `board` holds the size and the tools they are drawn with. |
| `maps/lab`, `labPlan`, `labDoors`, `labCamera`, `labCrowd` | Pip's lab for newcomers: its rooms and 120 spots, who stands where, its doors, looking around, and drawing a crowd at once. None of them draws a page. |
| `LabWorld`, `LabPicture`, `LabGuide`, `labTips` | The lab on screen: picking somebody up, the picture itself, the guide for a first visit, and what Pip says. |
| `ExitDoor`, `placeViews`, `pixelArt` | The exit door and whoever walks out of it, the small picture of a place in a lab door, and pictures drawn from numbers. |
| `seating`, `director`, `neighbours` | Who sits where, whose turn it is in a scene, and who meets whom. |
| `Scene`, `Sprite`, `pictures`, `Lighting` | Drawing a place, a character, and the light at this time of day. |
| `routes`, `useRoam`, `locals`, `plaza`, `social`, `conversations`, `seededRandom` | Where people walk, who stands together and what they say. |
| `Login`, `MyLogins`, `PasswordMaker`, `FillsIn`, `WhereUsed`, `appMatch`, `FillSetup`, `Backup`, `Settings` | The panels. |
| `Menu`, `fan` | Pip's face in the corner of the map and the three buttons he opens into: by tapping, or by holding and sliding. |
| `HomeBars`, `Toast`, `Sheet`, `Ask`, `kit`, `Knob`, `hooks`, `refused` | Shared controls, messages and helpers. |
| `DressUp`, `BadgePicker`, `Places`, `wardrobe`, `badgeLibrary`, `logos` | Clothes, icons, logos, stickers and new places. |
| `PipActor`, `PipSays`, `Speech`, `Guide` | Pip the owl. |
| `HarpocId`, `cardSwing`, `cardArt`, `cardWords`, `YourName` | The Harpoc ID on its strap. `cardSwing` moves it, `cardArt` draws it, and `cardWords` turns a name, a date and three numbers into its text. No login ever reaches them. |
| `prefs`, `quiet`, `QuietHours`, `audio`, `Motion`, `Sakuga` | Saved switches, Quiet Hours, sounds and movement. The drawn effects are in `src/ui/sakuga`: `pen` draws like a browser canvas on Skia, `effects` holds the shapes, `Drawn` plays them once. |

`src/copy.ts` and the native `strings.xml` hold shared wording. The [glossary](../GLOSSARY.md) says which words people may see, and a test enforces it.

### Engine and assets

`src/engine` has small pure modules: camera maths, a walkable grid with A* routes, and animation timing. `src/assets` turns a picture's id into a file. See [Artwork](ASSETS.md).

### Native module

| Files | Job |
| --- | --- |
| `VaultStore`, `VaultKeys`, `VaultAccess` | Encrypted database, keys, and who may read right now. |
| `VaultFormat` | The same format checks as `vaultDocument.ts`. |
| `SameLogin` | When two logins are one. The same rule as `src/features/demo/same.ts`. |
| `HarpocAutofillService`, `HarpocCredentialProvider`, `VaultFillActivity`, `SaveLoginActivity` | Android's entry points for filling and saving. |
| `SignInReader`, `LoginFields`, `SiteRules`, `Browsers`, `InstalledApps` | Reading a sign-in form and deciding who it belongs to. |
| `Backups`, `BackupCodec` | The locked backup file, also opened from the first lock screen when nothing exists yet. |
| `PasswordFiles`, `PasswordTable` | Opening and deleting another app's password file, and taking logins out as one. |
| `ReminderSheet` | Prints a page with empty lines to fill in by hand. |
| `MasterPasswordDialog`, `MasterPasswordRules`, `PasswordMaker`, `Clipboard` | Master password, new passwords and copying. |
| `FillSetup`, `FillCheck` | The setup checklist, and a fixed reason code for the last sign-in screen. |
| `PipScene`, `PipView`, `Sounds` | What people see and hear on the fill and save screens. |

The bridge name is `HarpocFeedback`. The database key never crosses it. The open document does cross it, when the vault opens and when it saves.

## Saved data

### The vault

The vault is one SQLCipher database, `harpoc-vault.db`, in Android's no-backup folder. Its schema version is 1 and it has one table:

```sql
CREATE TABLE vault_state (id INTEGER PRIMARY KEY CHECK (id = 1), payload BLOB NOT NULL)
```

The single row holds the whole document as JSON, format version 3:

```text
{ version: 3, revision, friends, rooms, records, links, nextId, apart?, owner? }
```

| Field | Meaning |
| --- | --- |
| `revision` | Goes up by one with each save. |
| `friends` | Characters: `id`, `name`, `identity` (username or email), `space` (index into `rooms`), `sprite`, `badge`, and optional `head`, `marker`, `look`, `note`, `empty`, `originRoom`, `originSprite`, `deletedAt`. |
| `rooms` | Places: `name` and `theme`, one of 17 templates. At least one must exist. |
| `records` | `[id, { value, question?, answer?, note, misses, until, memo?, changedAt?, oldPasswords? }]`. `value` is the password or the note. `memo` holds extra details, up to 10,000 characters. `oldPasswords` keeps the last five, newest first, as `{ value, replacedAt }`. Notes have none of these three. |
| `links` | `[id, { portrait, apps: [{ packageName, label, signers }], sites: ["example.com"] }]`. Where a login may be filled. |
| `nextId` | The next character id. Ids are never reused. |
| `apart` | Optional. `[[4, 9], [2, 5, 7]]`: logins someone said are different, although they look alike. Everyone in a group differs from everyone else in it. A damaged list is left out, never a reason to refuse. |
| `owner` | Optional. `{ since, name? }` for the Harpoc ID: when Harpoc started keeping these logins, and a name of up to 40 characters if someone gave one. A damaged one is left out, never a reason to refuse. |


Rules worth knowing:

- **Saves can't overwrite newer data.** The store compares `revision` inside the same transaction. A save answers `saved`, `stale` or `failed`. After `stale`, the app reloads. It also checks when it comes back to the front, because the fill screen can save too.
- **Kotlin and TypeScript apply the same checks.** This repetition is deliberate: the fill screen reads the vault without starting the app. Both run `tests/vault-samples/samples.json`, so change both together.
- **One rule decides whether two logins are the same,** for adding, editing, bringing in and bringing back. A name alone never joins two. Both sides run `tests/same-login/samples.json`, so change them together.

  | Username | Website or app | Name | Treated as |
  | --- | --- | --- | --- |
  | Same | They share one | Any | The same login |
  | Same | Both have websites, none shared | Same | Two logins |
  | Same | Anything else, such as no website | Same | Maybe the same. Pip asks |
  | Neither has one | They share one | Any | Maybe the same. Pip asks |
  | Anything else | | | Two logins |

- **"They're different" is remembered** in `apart`. It comes from Keep both, from the check-up, and from bringing a list in. A login typed again is still a question.
- **Saving from another app** uses the same rule, and also offers a login whose name only looks alike, such as "Shop" for shop.com. It never changes a password without asking.
- **A list never drops a password.** Everyone in one question has to fit with everyone else in it, so two websites can't become one login. When there are more passwords than one login can keep, they all move in as separate logins. `leftBehind` in `src/features/import/choices.ts` names whoever stays behind.
- **No username** is saved as the marker `No username`. It is never shown in a box, filled, copied or taken out.
- **Versions 1 and 2 still open.** Version 1 allowed one app per login. Version 2 had no extra details or earlier passwords. They are converted in memory and written as version 3 on the next save. A failed conversion changes nothing. An older Harpoc can't open version 3. Harpoc 0.9.0 can't open a version 3 that has `apart`, so its backup needs a newer Harpoc. For the same reason, Harpoc 0.11.2 and older can't open anything saved by 0.12.0, which has `owner`.
- **A new Harpoc starts its days on the day it is set up.** One from before 0.12.0 has no start date, so it takes the day Android says the app was installed. That is written with the next save, never just by opening Harpoc. A backup brings its own date and name, and one without them keeps what is there.
- **Newcomers** are logins and notes brought in from a file or from notes. They all have the same `sprite`, the number `newcomer` in `model.ts`, until their owner dresses them up. No key was added to the saved format, so older versions and backups open as before. They go to a place named New arrivals, which is made once and used again as long as it is there.
- **New arrivals is a lab** only on screen. It is still saved as an ordinary place with theme 16. `shownAs` turns that into `labTheme`, a number that is never saved, so an older Harpoc and older backups keep working. The 120 spots of a lab page belong to nobody: `planLab` works them out from the names, so logins of one app stand together.
- **Moving somebody** always goes through `DemoSession.send`. They take the spot of a free character, and the free character takes theirs, so no place gets bigger or smaller. Without a free character the place is full and nothing changes. From the lab the free character simply leaves. Nobody can be moved into the lab.
- **Seven places** are the most one town can have, next to New arrivals, because the lab has seven doors. A town that had more keeps them all.
- **Deleting a login** leaves a free character at its spot, so the place still has room for the next one.
- **Free characters** come with every new place except New arrivals, enough to use its activities. Deleting a place sends them away, while its logins and notes move to the first place.
- **Blank characters** have no record. **Notes**, blank characters and logins with a secret question can't have links.
- **A site** is a lower-case ASCII host with a dot, and never a path, port or full address. The saved-file check looks only at this shape, so a newer domain list can never stop old logins from opening.
- **Chosen while adding a login,** apps and websites are saved together with it in one save. The app is checked against the phone's own list again first. Nothing is connected without a tap, because any app can call itself Facebook.
- **An app** appears once per login. Several logins may share an app or site.
- **Deleted logins** keep their data and links for 30 days with `deletedAt` set, then are removed. They are never shown, searched or filled. They stay in the stored list because places are stored by position.
- **Order matters.** Places store a template's number and characters store a sticker's number, so never reorder `templates` or `markers` in `model.ts`. A `sprite` number also decides a character's default look.

There are no tables for families, email identities or single sign-on. Those ideas are in the glossary but not built. Two logins sharing an email address must never be treated as single sign-on.

### Everything else on the phone

| Data | Where | Encrypted |
| --- | --- | --- |
| Wrapped database keys | `vault-keys-v1`, no-backup folder | Yes |
| Imported pictures and their groups | `resident-images`, app documents | No |
| Switches such as `quiet-buttons`, `calm-motion`, `hide-resident-badges`, `first-steps-done`, `asked-name`, `lock-right-away`, `lock-one-minute`, `list-first`, `sounds-on-vibrate`, `pip-tour-owl-v2` | Empty marker files, app documents | No |
| When a backup reminder was put off | `backup-later`, a time | No |
| Quiet Hours times | `quiet-hours-v1.json`, app documents | No |
| Preview lock on older Android | SecureStore, `harpoc.evaluation.lock.v1` | Yes |
| Last sign-in screen result | `fill-check`, one fixed code with no names | No |

Changing any of these names would lose people's settings.

## Drawing and movement

- A place is 216 by 468 picture pixels, the shape of a phone. Each has twelve spots. A login keeps its spot, and free characters make room for a new one.
- Characters walk along paths drawn for each place, so nobody crosses water, walls or furniture. A called character steps out on the spot and everyone else stays where they are.
- A place loads all its pictures before it appears. Pictures stay in memory, so returning does not flash empty ground.
- Each character layer is drawn as one frame at whole screen pixels to keep pixel art sharp.
- The town stops moving while a panel covers it, in the background, and when Android's "remove animations" or Harpoc's own movement switch is on. Opening a panel does not redraw the town.
- Light follows the phone's clock: morning from 05:00, afternoon from noon, sunset from 17:00, night from 19:00.
- Whoever walks faces the way they go. `facing` in `steps.ts` works it out from the movement, because the shape of the screen changes the angle. Floating, swinging and hopping keep the side written in the activity. A test covers every activity on four screen shapes.
- Sounds are generated on the phone and follow the media volume. They rest on silent, on Do Not Disturb, in Quiet Hours and, unless a switch says otherwise, on vibrate. They never reveal which login was used.

## Choices to keep

- Keep one place for each rule. The session owns changes, `vaultDocument.ts` owns the format, and `SiteRules.kt` alone decides whether two addresses match.
- Add a new layer only when two real callers need it.
- Test through a module's public functions, not its internals.

See [Security design](SECURITY_DESIGN.md), [Filling in passwords](AUTOFILL.md) and [ADR 0001](adr/0001-fail-closed-vault-feasibility.md).
