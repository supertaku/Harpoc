# Harpoc enhancement plan

Status: approved by the owner on 2026-12-24. Step A approved. Steps B to F are built and in version 0.8.0. Step G needs other people. `docs/IMPLEMENTATION_STATUS.md` holds the evidence.

The plan covers five things: a livelier town, richer places, bringing in passwords from another app, a better welcome with a searchable How-to page, and what is missing before people can rely on Harpoc.

**How this was checked.** I read the code and looked at all 17 places, the welcome, the lock screen, Home, Add and Settings in a temporary browser copy with made-up logins. I did not see it on a phone or emulator, so nothing here is a claim about speed or touch.

## The short version

| # | Piece | Why this position |
| --- | --- | --- |
| 1 | Activities and wordless moments, tried first in Home and Picnic park | Biggest change in feeling. Proves the approach on one indoor and one outdoor place |
| 2 | Bring passwords in | Makes Harpoc useful on day one |
| 3 | Safety basics that import makes urgent | Once 150 real passwords are inside, a lost phone or forgotten master password hurts |
| 4 | How-to page and new welcome | Best made once the features they show exist |
| 5 | Redesign the other 15 places | Large but low risk. Can go out a few at a time |
| 6 | Before real use | Outside review, final signing key, artwork licence. Start asking now, because the answers come from other people |

**One warning.** Import invites people to put in *real* passwords, but the project's own rule is still "please use made-up logins". Pieces 1 to 5 can be built and tested with made-up files. Import should not reach real users until piece 6 is settled.

---

## 1. What I saw

**Already good; keep it.** Pip, the warm cards and buttons, the night lighting, the short wording, and the Add and Settings screens. This plan does not redesign them.

**What makes the town feel empty**

1. **Nobody uses anything.** Characters walk, stand, sometimes sit on the ground, and greet. Slides, swings, tables, beds and pianos are only pictures. The café's seated guests are fixed extras, not your characters.
2. **Your characters stay near the middle.** `nearHome` in `routes.ts` keeps each one close to the glowing circle or where you dropped it. Most play equipment is outside that area, so they could never reach it.
3. **Meetings are talk.** One pair at a time gets an emoji and one of ten fixed line pairs. Very little is said with the body.

**What makes the places feel unfinished**

1. **Things are sprinkled, not arranged.** Filler objects come from a list per place in `scenery.ts` and are scattered evenly, so nothing draws the eye. Picnic park ends up with about seven near-identical red playhouses.
2. **Pixels come in different sizes.** Giant flowers and trees stand beside tiny ones. This is the main reason it looks like a collage.
3. **Small copies of big buildings.** A mini mushroom house stands near the giant one, and a mini gym near the big gym.
4. **All six interiors are one large bare room** with the same purple rug, the same curtains and furniture pushed to the edges. In Cozy home the fridge and stove stand mid-floor, with no kitchen around them. Home is the first place people see, and most of that first screen is floor.
5. **Odd details.** Taxis parked on pavements, solar panels lying about at Orbit station, animal-shaped bushes in the sea at Sunset pier, and dirt strips that lead nowhere in Market day.

---

## 2. A livelier town

### Activity spots

Each place gets a list of **spots**: a slide, a table for two, a bed, a piano. A character picks a free spot, walks to it, uses it, then leaves. It is one shared system, so a new activity is mostly a new entry in a list.

Good news about the art: sleeping, using a phone and reading a book are **already inside the character pictures we ship** (checked), with the phone and book drawn in. The sharper close-up pictures need those rows added.

| Activity | Where | What you see | Art |
| --- | --- | --- | --- |
| Slide | Picnic park | Climbs, sits at the top, wobbles, whooshes down, little puff, cheers. Often goes again | Ready |
| Swing | Picnic park, Mushroom wood | Swings higher and higher. A friend may push | Swing is animated |
| Trampoline | Hoops | Bounces, now and then a flip | Ready |
| Dining for two | Café, Home, Picnic park | Sit facing each other, food appears, bites, steam. One steals a chip | Seated pose ready, small food pictures to add |
| Nap | Home | Climbs into bed under a blanket, "z z z" | Pose ready, blanket to add |
| Reading | Library, Home, benches | Turns pages, sometimes nods off | Ready |
| On the phone | Anywhere | Giggles at the phone. A friend peeks over | Ready |
| Music | Music studio, Home | Plays; others nearby sway | Seated pose, notes to add |
| Basketball | Hoops | Pass, shoot, miss, shrug | Ball path to add |
| Campfire | Pine camp | A circle sits down; marshmallow catches fire | Seated pose, fire ready |
| Fishing | Sunset pier | Waits, tugs, catches a boot | Rod to add |
| Tag and hide-and-seek | Outdoor places | One chases three; one hides behind a tree with hair showing | Ready |
| Feeding birds, petting the cat or puppy | Outdoors, Home | Birds gather; the pet flops over | Mostly ready |
| Window shopping, looking at exhibits | Market day, Museum | Leans in, copies the statue's pose | Ready |

### Wordless moments between characters

Built from hops, turns, squashes, shared poses and the little emote pictures already bought. No words needed.

- High five that misses the first time
- Copycat: one hops, the other hops, faster and faster
- Both step aside the same way, three times, then laugh
- Hug with a small spin
- Sneeze that makes the other jump
- One falls asleep standing; the other gently turns them round
- Dance-off with a watching circle
- Sharing an umbrella or an ice cream
- Peekaboo from behind a tree
- Sneaking up, then "boo!"
- Rock-paper-scissors; the loser flops down
- Waving at someone who was waving at somebody else
- A yawn that spreads through the group
- Conga line, joined one by one
- Pip walks past and everyone suddenly behaves

**Rhythm.** Aim for one small thing visible every 5 to 8 seconds, one shared moment every 20 to 30, and a rare treat every few minutes (rainbow, parade, balloon seller). At night there are more naps, campfires and quiet pairs.

### Free characters in new places

Added by the owner on 2026-12-25. A new place built from a template is never empty. It comes with free characters who look after nothing yet.

- **How many:** enough for every seat of every activity there, at least 8. No fixed number for all places.
- They are ordinary extra characters: saved, tappable, and easy to delete or give a login.
- When a place is deleted they wave goodbye. Logins and notes move to the first place.
- Up to about 70% of the people on screen may be busy at once, so some always walk about.

### Rules it must keep

- **Tapping always wins.** Any character stops at once when tapped, dragged or called over.
- **What characters do never hints at what they hold.** Nobody looks worried because a password is weak: people see your screen. Activities are picked at random, never from login details.
- Movement off, Quiet Hours and any open panel pause or calm activities, as today.
- Raise the number of busy characters only as far as a slower phone copes.

### How to build it

- New `activities.ts`: spots per place, each with its position, the cell to walk to, seats, pose, length and whether it suits Quiet Hours.
- New `duets.ts`: wordless moments as short timed steps for two or more characters.
- `useRoam.ts`: add "go to a spot, use it, leave" beside strolling, with one shared list of taken spots.
- `routes.ts`: let a character leave its neighbourhood for a spot, then return. Furniture still blocks walking; characters go to a cell beside it and hop on.
- `Sprite.tsx`: add sleep, phone and reading poses. `prepare-character-hd.mjs`: include those rows.
- `Speech.tsx` already has an `Emote` component to reuse. `conversations.ts` stays, used less often.

**Checks.** Every spot can be reached in every place; no two characters share a seat; tapping, dragging or locking mid-slide leaves nobody stuck; login text never enters these files.

---

## 3. Richer places

### Design rules

1. **One pixel size per place.** Remove or redraw what doesn't match. This one rule fixes the most.
2. **Three to five zones per place**, each a small scene with something to do, joined by paths that lead somewhere. Leave calm ground between them.
3. **One landmark**, never a small copy of it.
4. **Life near the centre.** The first screen shows only about a third of an outdoor place, so at least two activities must be visible there.
5. **Something always moves:** water, smoke, butterflies, a clock. Indoors, nothing moves today.
6. **Four or more real differences between interiors:** room shapes, floor, walls, light and centre rug.

### Interiors

Keep the outer size so saved positions stay valid, but add **inside walls and doorways** so each becomes several rooms.

| Place | New layout | Moving things |
| --- | --- | --- |
| **Cozy home** (first) | Kitchen with a real counter and table, living room with sofa and TV, bedroom, sunny music corner | Fireplace, TV, clock, kettle steam |
| Café | Counter with queue, window booths, open kitchen, outdoor terrace | Oven, coffee machine, waiter carrying plates |
| Library | Tall shelf aisles, reading nook, study tables, children's corner | Clock, page turning, dust in the light |
| Office | Desk area, glass meeting room, break room | Screens, printer, coffee |
| Music studio | Recording booth behind glass, small stage, listening sofa | Stage lights, notes, speakers |
| Museum | Three galleries joined by arches, one grand centrepiece | Visitors, a guard who nods off |

Lamps, windows and the fire should also light rooms at night. Outdoor places already do this beautifully.

### Outdoor places

| Place | Main changes |
| --- | --- |
| **Picnic park** (first) | One real playground near the centre (slide, swings, sandbox, one playhouse), picnic lawn, duck pond with the pier |
| Meadow | Farm corner, flower field with butterflies, riverbank picnic |
| Downtown | Cars on roads only, a fountain square, shop fronts along the pavement, a bus that stops |
| Orbit station | Landing pad, glass garden, solar panels in one tidy field, a floating robot |
| Hoops | Court with a crowd, skate corner, snack stand |
| Sunset pier | Rounder coastline, swimming area, fishing end, ice cream stand. Bushes out of the sea |
| Market day | Two proper rows of stalls to walk between, a food square. Remove the loose dirt strips |
| Pine camp | One campfire circle as the heart, tents around it, river crossing |
| Mushroom wood | Fairy ring, tea table, glowing path at night. Fewer statues |
| Rescue bay | Fire engine in its bay, training yard, helipad with a real helicopter |
| Moonlit sanctuary | Keep the mood; add candles, drifting mist, a stargazing lawn |

**The map between places.** Show each place in the Places list as a small live picture with who is inside. Add little path signs at the edges naming the next place.

**How.** New art goes through `limezu-selection.json` and `environmentAnimations.ts`. Layouts live in `scenery.ts`, `plans.ts` and `indoor.ts`. Never reorder `templates` or `markers`, because saved towns point at them by number. Bought artwork stays out of the public repository.

**Checks.** After each redesign: nobody is trapped, every edge can be reached, saved characters stand on open ground, and the first screen shows two activities.

---

## 4. Bring passwords in

### What people do

1. Add → **Bring passwords in**, also offered at the end of setup and in My logins.
2. **"Where are they now?"** Pick an app and see its short steps. For Google: Chrome → Settings → Google Password Manager → Settings → Export → Download. Android asks for the screen lock.
3. **Choose the file.** Harpoc reads it on the phone. It has no internet access.
4. **Check the list.** "We found 148 logins." Everything is ticked, with three small groups: ready, already here, needs a look.
5. **Move them in.** Characters arrive in a small parade, each with a random look, an icon and a place that suits it. All logins work at once.
6. **Delete the file.** Harpoc offers to do it, because that file shows every password to anyone holding the phone. If Android doesn't allow it, Harpoc shows how, and reminds about the bin and any cloud copy.
7. **Make a backup now.** One button.

### Which apps

**Start with a password file (CSV).** Nearly every password app can make one.

| Source | Status |
| --- | --- |
| Google / Chrome, Firefox, Apple, Dashlane, NordPass, Keeper, Bitwarden | File layout known from Bitwarden's published import rules |
| LastPass, 1Password, Proton Pass, Samsung Pass | Layout not confirmed. Get a sample made with fake logins first |
| Anything else | **"Which column is the password?"** The person taps the right columns |

**Later: straight from another app.** Android's new Credential Transfer needs no file, which is safer. It is still in beta, and I found no confirmed list of apps that support sending. Revisit when it is final.

### Awkward cases

| Case | What happens |
| --- | --- |
| No username (common) | Saved with "No username", editable later. Harpoc needs a value here today |
| No password | Skipped and listed, so nothing goes missing silently |
| Exact copy of one already here | Unticked, marked "already here" |
| Same site and username, different password | Shown side by side; the person picks. Never overwritten silently |
| No name | Made from the website: `accounts.google.com` → Google |
| Notes | Kept with the login (needs a new field, below) |
| Two-step codes, passkeys, cards | Can't come across yet. Count them and say so *before* the person deletes the old app |
| App entries from Google | Linked only if that app is installed, because Harpoc must record who signed it before filling |
| Hundreds of logins | A place shows 6 characters per page. Spread them over fitting places and offer to build missing ones |
| Phone dies halfway | All or nothing: one single save |

### How to build it

- New `src/features/import/` with plain, testable parts: read the file, recognise the app, match columns, tidy, find copies. No drawing code.
- `session.ts`: new `addMany`, saving everything in one step. Today `add` saves one at a time.
- Reuse `newLook`, `guessBadge`, `guessPlace`, `placeToBuild` and the two-step "found it, now use it" pattern from `Backup.tsx` and `Backups.kt`. Teach `guess.ts` about websites, not only names.
- Limits: 5 MB and 2,000 rows. File contents are never logged, copied to app storage or put in navigation.
- Reading must handle quotes, commas and line breaks inside passwords, and non-English letters.

**One change to the saved format, done once.** Add optional `memo` (notes), `changedAt` and `oldPasswords` to a login, as version 3. It must land in `vaultDocument.ts`, `VaultFormat.kt` and the shared samples together, open version 2 towns and backups, and be tested with an upgrade on a phone.

**Checks.** A made-up file per app, broken files, 2,000 rows, a password with every odd symbol surviving unchanged, stopping midway, and filling an imported login into a test website.

---

## 5. Welcome and How-to page

### How the demo videos work

**Recommendation: play the real screens instead of storing video files.** It looks like a video: Pip narrates, a finger taps, and there are play, pause, back and replay buttons. Underneath are Harpoc's own screens with pretend logins.

| | Real screens, played | Recorded videos |
| --- | --- | --- |
| Stays correct when the app changes | Yes | Re-record each time |
| App size | Almost nothing | Grows with each clip |
| Sharp, follows large text and Movement off | Yes | No |
| Real logins | Never touched; it uses a separate pretend session | Never touched |
| Other apps (Chrome, Android settings) | Drawn look-alikes | Real recordings |

This fits the code: the panels receive their logins from outside, and `DemoSession` can already run with samples in memory only. The demo player must never receive the real session.

### Welcome: five short pages

Each has one line and a looping demo of about 6 seconds. Skip stays on every page.

1. **Every character keeps one login safe.** A character moves in and hugs a key.
2. **Add one, or bring them all in.** Typing one, then a parade of imported ones.
3. **Call them over.** Search, and they run to the circle.
4. **I'll do the typing.** A pretend sign-in page gets filled.
5. **Only you can open it.** Master password, then fingerprint, then a backup. It says plainly that nobody can reset the master password.

After setup, one choice: **Add my first login**, **Bring passwords in** or **Look around**.

### How-to page

Open it from Settings, from Pip, and from a small "?" on each panel that jumps to the right question.

- Search box on top. It understands everyday words: "copy", "forgot", "new phone", "facebook won't fill".
- Groups fold. Questions fold. Opening one shows two to four short steps with the **demo below, which folds separately**.
- **"Show me"** closes the page and points at the real button.
- If nothing matches: "Try another word", plus the most asked questions.

| Group | Questions |
| --- | --- |
| **Start here** | How do I add a login? · How do I bring passwords from another app? · How do I find a login? · How do I copy a password? · How do I see a password? |
| **Filling in** | How do I turn on filling? · How do I fill a password in an app? · And on a website? · How do I save a login while signing in? · Why didn't Harpoc offer to fill? · What if my bank blocks it? |
| **Changing things** | How do I change a password? · How do I make a strong one? · How do I rename a login? · How do I delete one? · How do I get a deleted one back? |
| **Notes** | How do I keep a private note? · What is a secret question? · How do I remove it? |
| **Characters** | How do I dress one up? · How do I change the icon? · How do I use my own picture? · How do I move someone? · How do I add extra characters? |
| **Places** | How do I visit another place? · How do I build a new one? · How do I rename or remove one? |
| **Staying safe** | How do I lock Harpoc? · How do I use my fingerprint? · What if I forget my master password? · How do I make a backup? · How do I use a backup? · **How do I move to a new phone?** · What if I lose my phone? |
| **Look and sound** | How do I turn off sounds? · How do I stop the movement? · What is Quiet Hours? · How do I change the sky? · How do I hide icons from people nearby? |

### How to build it

- `howto.ts`: one entry per question with group, steps, extra search words and its demo.
- `DemoPlayer.tsx`: plays a list of steps (point, tap, type, wait, caption) over a panel with a pretend session.
- Reuse `Group` from `Settings.tsx`, `PipActor`, and the search approach in My logins. The new page replaces the five Help tips.
- Extend `wording.test.ts` to cover the new folders and the words in `howto.ts`.

**Checks.** Every question has steps and a demo; every demo runs to the end in a test, so a changed screen breaks the test and not the lesson. Then ask three non-technical people to do five tasks using only this page, and fix where they get stuck.

---

## 6. What we might miss for real life

### Must be settled before real passwords

| Gap | Why it matters | Next step |
| --- | --- | --- |
| No outside security review | Nobody independent has checked it | Owner decides who and when |
| Test signing key | Changing it later means everyone must back up and restore | Make the final key before the first real user, and keep it in two safe places |
| Lost phone = lost logins | There is no cloud copy. Harpoc already reminds people after 3 logins and every 14 days, and checks each backup opens, but "Later" is easy to tap and the file may stay on the same phone | Offer a backup right after an import, and help people keep a copy somewhere else |
| Forgotten master password | Nobody can reset it | Practise it now and then, and offer a printable reminder sheet to fill in by hand |
| Android 7 to 11 keeps nothing | Someone could type everything and lose it | Say so before anything can be typed, or don't allow installing |
| Filling barely tested in real apps | It is the daily job | Test current Chrome and the top 15 local apps with test accounts |
| Artwork licence for public release | Could force the app down | Ask LimeZu now |
| Large text, screen reader, slow phones unchecked | Non-technical and older users need these most | Test on a real low-cost phone |

### Missing features, most useful first

1. **Password check-up**, in My logins only: used twice, too weak, very old. No internet needed.
2. **Old passwords.** Changing a password should keep the last few, in case the website never saved the new one.
3. **Notes on a login**, for PINs, security answers and account numbers.
4. **Take my logins out.** A password file, behind the master password and a clear warning. People trust an app more when they can leave it.
5. **Lock timing.** Choose right away, 1 minute or 5 minutes. It is fixed at 5 today.
6. **List first.** An option to open on My logins. With 150 logins and a queue behind you, a list beats a town.
7. **Two-step codes.** Handy, but keeping them beside the password weakens them. Decide after the review.
8. **Someone you trust.** A guide for giving family an emergency backup.
9. **Card and ID notes** with ready-made boxes.
10. Later: passkeys, iPhone, cloud copy. Each is a project of its own.

### Sharing the app

- **Android's developer checks** began on 30 September 2026 in Brazil, Indonesia, Singapore and Thailand, and spread worldwide from 2027. I found no date for the Philippines. Apps shared outside Google Play will need a verified developer; a free limited option covers up to 20 devices.
- **Google Play** asks new personal accounts for 12 testers over 14 days in a row before release. It also needs a privacy policy and a data safety form.
- **Problem reports.** Harpoc has no internet access, so add "Copy details for a report" with version and phone model only, never login details.

---

## 7. Order of work

| Step | Includes | Done when |
| --- | --- | --- |
| **A. First look** | Activity system, 6 activities, 6 wordless moments, new Cozy home and Picnic park | Runs on a real phone. **Owner says it feels alive before going on** |
| **B. Saved format 3** | Notes, old passwords, change date | Old towns and backups still open |
| **C. Bring passwords in** | Google, Bitwarden and "match the columns" first; then the others | Made-up files from each app come in complete |
| **D. Safety basics** | Backup after import, password check-up, lock timing, take logins out | All work in airplane mode |
| **E. How-to and welcome** | Demo player, all questions, five welcome pages | Three non-technical people finish five tasks |
| **F. The rest of town** | 15 places, 3 at a time, with their activities | Every place passes the section 3 checks |
| **G. Real use** | Review, signing key, licence, phones | Every "must" above is settled |

G's questions to other people start now, next to A. Each step becomes numbered issues here when it starts, and evidence goes in `docs/IMPLEMENTATION_STATUS.md`.

## 8. What the owner chose (2026-12-24)

1. **Demos:** play the real screens like a video.
2. **Who gets it first:** the owner and friends, by updating the APK on the GitHub releases page. Google Play comes later.
3. **First import sources:** Google and Bitwarden.
4. **Language:** English only.
5. **Scope:** import, password check-up and How-to are added to the scope.

## Sources

- [Bitwarden: how imports are read](https://bitwarden.com/help/condition-bitwarden-import/)
- [Google: export passwords](https://support.google.com/chrome/answer/13068232) and [passkeys and passwords help](https://support.google.com/accounts/answer/10500247)
- [Android Credential Transfer](https://developer.android.com/identity/sign-in/credential-transfer) and [its releases](https://developer.android.com/jetpack/androidx/releases/credentials-providerevents)
- [Android developer verification](https://developer.android.com/developer-verification/guides) and [limited distribution](https://support.google.com/android-developer-console/answer/16650243)
- [Google Play testing rule](https://support.google.com/googleplay/android-developer/answer/14151465)
- [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
