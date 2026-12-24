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

Leaving the app starts a five-minute window. Coming back sooner keeps the vault open. `returnWindow.ts` compares clock times on return because Android can pause timers. The native side keeps its own five-minute limit and wipes the key. Locking by hand closes both at once.

## Main modules

### Session (`src/features/demo`)

| File | Job |
| --- | --- |
| `vaultDocument.ts` | The saved format: its types, checks and version 1 upgrade. |
| `session.ts` | Every change to logins, notes, characters and places. Each change goes through one `commit` that checks and saves the whole document before memory changes. |
| `autofill.ts` | The typed bridge to the native module. |
| `symbolLock.ts` | The symbol sequence for the older-Android preview. Three misses mean a 60-second wait. |
| `returnWindow.ts` | The five-minute return rule. |

### Town (`src/features/pocket`)

| Files | Job |
| --- | --- |
| `PocketWorld`, `Walker`, `Wanderers`, `Visitors`, `EdgeTravel` | One place on screen: panning, zooming, walking, dragging and leaving over an edge. |
| `Scene`, `Sprite`, `pictures`, `scenery`, `indoor`, `plans`, `outskirts`, `doors`, `Lighting` | Drawing a place, a character, and the light at this time of day. |
| `routes`, `useRoam`, `locals`, `plaza`, `social`, `conversations`, `seededRandom` | Where people walk, who stands together and what they say. |
| `Login`, `MyLogins`, `PasswordMaker`, `FillsIn`, `FillSetup`, `Backup`, `Settings` | The panels. |
| `HomeBars`, `Toast`, `Sheet`, `Ask`, `kit`, `hooks`, `refused` | Shared controls, messages and helpers. |
| `DressUp`, `BadgePicker`, `Places`, `wardrobe`, `badgeLibrary` | Clothes, icons, stickers and new places. |
| `PipActor`, `PipSays`, `Speech`, `Guide` | Pip the owl. |
| `prefs`, `quiet`, `QuietHours`, `audio`, `Motion`, `Sakuga` | Saved switches, Quiet Hours, sounds and movement. |

`src/copy.ts` and the native `strings.xml` hold shared wording. The [glossary](../GLOSSARY.md) says which words people may see, and a test enforces it.

### Engine and assets

`src/engine` has small pure modules: camera maths, a walkable grid with A* routes, and animation timing. `src/assets` turns a picture's id into a file. See [Artwork](ASSETS.md).

### Native module

| Files | Job |
| --- | --- |
| `VaultStore`, `VaultKeys`, `VaultAccess` | Encrypted database, keys, and who may read right now. |
| `VaultFormat` | The same format checks as `vaultDocument.ts`. |
| `HarpocAutofillService`, `HarpocCredentialProvider`, `VaultFillActivity`, `SaveLoginActivity` | Android's entry points for filling and saving. |
| `SignInReader`, `LoginFields`, `SiteRules`, `Browsers`, `InstalledApps` | Reading a sign-in form and deciding who it belongs to. |
| `Backups`, `BackupCodec` | The locked backup file. |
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

The single row holds the whole document as JSON, format version 2:

```text
{ version: 2, revision, friends, rooms, records, links, nextId }
```

| Field | Meaning |
| --- | --- |
| `revision` | Goes up by one with each save. |
| `friends` | Characters: `id`, `name`, `identity` (username or email), `space` (index into `rooms`), `sprite`, `badge`, and optional `head`, `marker`, `look`, `note`, `empty`, `originRoom`, `originSprite`, `deletedAt`. |
| `rooms` | Places: `name` and `theme`, one of 17 templates. At least one must exist. |
| `records` | `[id, { value, question?, answer?, note, misses, until }]`. `value` is the password or the note. |
| `links` | `[id, { portrait, apps: [{ packageName, label, signers }], sites: ["example.com"] }]`. Where a login may be filled. |
| `nextId` | The next character id. Ids are never reused. |

Rules worth knowing:

- **Saves can't overwrite newer data.** The store compares `revision` inside the same transaction. A save answers `saved`, `stale` or `failed`. After `stale`, the app reloads. It also checks when it comes back to the front, because the fill screen can save too.
- **Kotlin and TypeScript apply the same checks.** This repetition is deliberate: the fill screen reads the vault without starting the app. Both run `tests/vault-samples/samples.json`, so change both together.
- **Version 1 still opens.** It allowed one app per login. It is converted in memory and written as version 2 on the next save. A failed conversion changes nothing.
- **Blank characters** have no record. **Notes**, blank characters and logins with a secret question can't have links.
- **A site** is a lower-case ASCII host with a dot, and never a path, port or full address. The saved-file check looks only at this shape, so a newer domain list can never stop old logins from opening.
- **An app** appears once per login. Several logins may share an app or site.
- **Deleted logins** keep their data and links for 30 days with `deletedAt` set, then are removed. They are never shown, searched or filled. They stay in the stored list because places are stored by position.
- **Order matters.** Places store a template's number and characters store a sticker's number, so never reorder `templates` or `markers` in `model.ts`. A `sprite` number also decides a character's default look.

There are no tables for families, email identities or single sign-on. Those ideas are in the glossary but not built. Two logins sharing an email address must never be treated as single sign-on.

### Everything else on the phone

| Data | Where | Encrypted |
| --- | --- | --- |
| Wrapped database keys | `vault-keys-v1`, no-backup folder | Yes |
| Imported pictures and their groups | `resident-images`, app documents | No |
| Switches such as `quiet-buttons`, `calm-motion`, `hide-resident-badges`, `first-steps-done`, `pip-tour-owl-v2` | Empty marker files, app documents | No |
| Quiet Hours times | `quiet-hours-v1.json`, app documents | No |
| Preview lock on older Android | SecureStore, `harpoc.evaluation.lock.v1` | Yes |
| Last sign-in screen result | `fill-check`, one fixed code with no names | No |

Changing any of these names would lose people's settings.

## Drawing and movement

- Outdoor and indoor plans share the same geometry for paving and walking. A route search avoids water, buildings and the circle where a called character stands.
- A place loads all its pictures before it appears. Pictures stay in memory, so returning does not flash empty ground.
- Each character layer is drawn as one frame at whole screen pixels to keep pixel art sharp.
- The town stops moving while a panel covers it, in the background, and when Android's "remove animations" or Harpoc's own movement switch is on. Opening a panel does not redraw the town.
- Light follows the phone's clock: morning from 05:00, afternoon from noon, sunset from 17:00, night from 19:00.
- Sounds are generated on the phone. They follow Harpoc's switch and silent mode, and never reveal which login was used.

## Choices to keep

- Keep one place for each rule. The session owns changes, `vaultDocument.ts` owns the format, and `SiteRules.kt` alone decides whether two addresses match.
- Add a new layer only when two real callers need it.
- Test through a module's public functions, not its internals.

See [Security design](SECURITY_DESIGN.md), [Filling in passwords](AUTOFILL.md) and [ADR 0001](adr/0001-fail-closed-vault-feasibility.md).
