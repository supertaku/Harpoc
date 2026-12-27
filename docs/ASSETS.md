# Artwork

Harpoc's town uses pixel art bought from LimeZu. The bought files are private and never go into Git. Without them, the app still builds and its tests still pass, using simple generated pictures.

| Pack | What it is | In Git |
| --- | --- | --- |
| `limezu` | 788 selected definitions, backed by 785 pictures | Only the list, never the pictures |
| `placeholder` | Generated development pictures, 126 definitions | Yes |
| `alternate` | A second generated pack that proves a pack can be swapped, 126 definitions | Yes |

The LimeZu selection has 255 character, 211 prop, 142 furniture, 87 animated scenery, 54 ground, 38 building and 1 interior definition.

## Where files live

| Path | Contents |
| --- | --- |
| `Harpoc Assets/modernexteriors-win/`, `Harpoc Assets/moderninteriors-win/` | The original purchase. Private, ignored by Git, never edited. |
| `scripts/assets/limezu-selection.json` | Which files and crops the app uses. |
| `assets/manifests/*.json` | One manifest per pack. |
| `assets/generated/premium/`, `assets/generated/character-hd/` | Pictures made from the originals. Private and ignored. |
| `src/assets/premiumAssetBundle.ts`, `src/assets/premiumCharacterHdBundle.ts` | Generated lists that let the bundler find those pictures. |
| `assets/pocket/` | Harpoc's own art: Pip, the puppy and icons. |

## Preparing the pictures

```sh
npm run discover:premium-assets
npm run prepare:premium-assets -- --mode=auto
npm run validate:premium-assets
npm run report:premium-assets
```

| Mode | What it does |
| --- | --- |
| `auto` | Uses the private files when they exist and turns the pack off when they don't. A pack that is already valid is left alone. This is the normal choice. |
| `premium` | Rebuilds everything, and stops with a clear error if a file is missing. |
| `placeholder` | Turns the LimeZu pack off. |

`npm start`, `npm test`, `npm run android`, `npm run ios` and the export commands prepare pictures first. Direct `npx expo …` commands don't, so prepare by hand before using them.

The pipeline crops exact rectangles, records SHA-256 hashes of every source and result, writes the manifest and the lists, and saves a report under `.tmp/phase2/`. `prepare-character-hd.mjs` makes sharper 4× versions of the character sheets for close views. It smooths edges and adds no new detail or frames.

## Manifest rules

A manifest has a schema version, a pack id and version, licence and credit details, assets, fallbacks, layers, animations and supported character combinations.

- **Ids describe meaning**, such as `terrain.grass.default`. The first part must match the category. App code and saved looks use ids only, never file names or crop positions.
- **Each asset** gives a path inside its pack, a category and a size. It may add a frame rectangle, anchor, pivot, collision bounds and palettes. Without a frame, the whole picture is used. Without an anchor, the bottom centre is used.
- **Character parts** may add `layerOrder`, a `layerOffset` in pixels from the body's top-left corner, a body type and compatible body types.
- **Combinations** list one body and its outfits. Each outfit must accept that body's type.
- **Animations** give a direction (`north`, `east`, `south`, `west`), frames, a frame time and whether they loop. Optional `layerFrames` must have as many frames as the body.
- **Fallbacks** name a stand-in for each category and one default. Palette names are recorded, but recolouring isn't built.

`validateAssetManifest(input: unknown): readonly ValidationIssue[]` returns every problem as `{ path, code, message }`. An empty list means valid. It never throws and doesn't open pictures. It rejects:

- missing pack, licence or credit details, repeated or badly formed ids, and an id that doesn't match its category;
- absolute paths, or paths that leave the pack folder;
- sizes of zero or less, more than 8,192 pixels on a side, or more than 16 MiB when decoded (width × height × 4);
- frames, anchors or collision bounds outside the picture;
- animations with a missing asset or bad timing, repeated or missing layers, and offsets that aren't numbers;
- combinations with an unknown or unsupported part, and fallbacks that are missing or in the wrong category.

| Command | Checks |
| --- | --- |
| `npm run validate:assets` | `placeholder` and `alternate`: the manifest, and that every file exists inside its pack and isn't a symbolic link. |
| `npm run validate:premium-assets` | `limezu`: originals, results, manifest and hashes all match, or the pack is correctly turned off. |

Neither command compares a picture's real size with the manifest. They use Node's `--experimental-strip-types`, and Node may print a harmless `MODULE_TYPELESS_PACKAGE_JSON` warning.

The clothing editor keeps at most 24 decoded pictures or an estimated 4 MiB. These limits are estimates, not measured graphics memory.

## How the LimeZu character sheets work

- The app uses the 16×16 set. The 32 and 48 pixel sets show the same scenes, cost far more memory and break the size limits.
- One adult frame is 16×32 pixels. Idle is the row at `y = 32` and walk is the row at `y = 64`. Each has four groups of six frames, starting at `x = 0, 96, 192, 288`, facing east, north, west and south.
- Layers go body, eyes, outfit, hair, accessory. Outfits are one piece, so there are no separate tops, trousers or shoes.
- Only adult sheets are used. Children in the town are smaller adults, because the child sheets have a different, unmapped layout.
- The sheets don't state frame times or anchors. Harpoc's timings are its own.
- Animated scenery comes from sprite sheets listed in `src/engine/animation/environmentAnimations.ts`.

## Licence and credit

This is a record of the terms we read, not legal advice.

- Both LimeZu licences allow use in commercial and free projects, need credit, and forbid selling or sharing the art as assets, edited or not. The official pages are [Modern Exteriors](https://limezu.itch.io/modernexteriors) and [Modern Interiors](https://limezu.itch.io/moderninteriors). The app's Credits screen links both. Keep it.
- **Still open:** neither licence clearly covers giving the public an app with a large set of characters to mix and match. Ask LimeZu before a full public release. Pictures inside an APK can be extracted, whatever the packaging.
- The exact versions of the bought packs are unknown.
- `Character Generator 2.0 Setup.exe` came with the files. It was never run and isn't used. Don't run or ship it.
- Never publish originals, generated LimeZu pictures, contact sheets or source archives, and don't add a way to export them from the app.

Reference hashes for the supplied licence files (SHA-256):

| File | Hash |
| --- | --- |
| `Modern_Exteriors_License.pdf` | `64AAE67044CCFC7E1E059A49B4A30DE438E7834BBF7EFDCD59BC9902457B6EC1` |
| Interiors `LICENSE.txt` | `E33EFFD51253BB90C0D83FB555405F300273E9772D5EB84105327B6FA3EAB4C5` |

Other credits: [app and bank logos](../assets/pocket/badges/README.md), [Sakuga effects (MIT)](../assets/pocket/Sakuga-LICENSE), and the [Nunito](../modules/harpoc-feedback/licenses/nunito-OFL.txt) and [Pixelify Sans](../modules/harpoc-feedback/licenses/pixelify-sans-OFL.txt) fonts (OFL).

## Look and feel

- Pixel art stays sharp: nearest-neighbour drawing at whole screen pixels.
- Cream panels and dark brown outlines. **Yellow is the one thing to do next**, once on a page. Green means chosen or done, red can't be taken back easily. Everything else is outlined, with a small coloured icon that keeps its colour all over the app. Only Cancel, Later and Not now are just words. Icons always come with a word, apart from close, back, copy, lock, the eye, the moon, Pip's face on the menu, and the row at the bottom of My logins, which works like other apps' toolbars.
- A box has its name above it and one example inside. The box being typed in lights up, a finished one gets a tick, and the button that saves stays above the keyboard. Things few people need are folded away behind a line that says what is in it. Shared colours and controls are in `src/features/pocket/kit.tsx`.
- Buttons are at least 48 dp. Each place uses one matching set of buildings and props.
- A login for a well-known app or bank shows its logo above the character's head and no name. Only plain icons keep a short name below. The logos and the words that find them are in `src/features/pocket/logos.ts`.
- Short bursts of movement are drawn like anime: a star when something is pressed or picked, a crescent when the menu opens, a splash when a switch flips. The drawings come from [Sakuga VFX](https://github.com/finktheartist/sakuga-vfx) (MIT), rebuilt in Harpoc's colours in `src/ui/sakuga`. They play once, last under a second, never block a tap, and are gone when Movement is off.
- One person speaks at a time, and a called character is easy to tell from the others.

## Pip

Pip is an owl detective with a teal hat, round glasses, a caramel coat and a gold key. He is a Blender model made entirely from code, based on an earlier painted portrait. One model makes his acts, still pictures, launcher icons and town sprite, so he always matches.

You need Blender 5.2 and Python with NumPy, SciPy and Pillow. `DIR` is an empty working folder. Give Blender its full path.

1. **Acts:** `blender -b -P scripts/assets/pip-model.py -- clip idle,talk,hello DIR 640`, then `python scripts/assets/pip-sheets.py DIR`.
2. **Still pictures:** `blender -b -P scripts/assets/pip-model.py -- still logo,doze,hum DIR 1254`, then `python scripts/assets/pip-stills.py DIR`.
3. **Town sprite:** render the `town` clip, then `python scripts/assets/pip-town.py DIR`.
4. **Launcher icons:** `node scripts/assets/pip-sprites.cjs`.

Poses and timing are in `scripts/assets/pip_acts.py`. The app plays 12 drawings a second. If an act's frame count or view changes, update `src/features/pocket/PipActor.tsx` and `PipAct` in `PipView.kt` too.

### Rare moments

Six acts belong to one moment each. When each one plays is decided in `src/features/pocket/moments.ts` or on the screen itself, never by what a login holds.

| Act | Moment | Drawing | Words |
| --- | --- | --- | --- |
| `write` | Filling in a login in another app or website | Writes three wavy lines with a quill. They are always the same three. | "Writing it in…" · "There. Neat handwriting, if I say so myself." |
| `angry` | A wrong finger, face or master password. Never after Cancel. | Feathers up, hat pushed back, one fist raised | "WHO ARE YOU!?" · third time: "Blink twice if you're really you." The second, "Hmm. You again.", uses `find`, and he keeps searching with it after each shout. |
| `juggle` | A password was copied. Not for a username or note. | Tosses it like a hot potato | "Hot, hot, hot! Paste it quick, I drop it in a minute." · if Harpoc sees it clear: "Phew. Gone." |
| `packed` | The last backup is over 14 days old and something changed since | Sits on a packed suitcase | "My bags are packed. Where's our backup?" · after one is made: "Now I can unpack." |
| `yawn` | Harpoc is opened between 11 pm and 4 am, once a night | Yawns in a nightcap | "Still up? Me too. I'm an owl, what's your excuse?" |
| `dizzy` | Ten quick taps on Pip on the lock screen | Swirly eyes and stars, then shakes it off | "Whoa. Which one of you is real?" |

`write` and `angry` are also in the Android module, because they play on Android's own screens. A joke that carries news has a plain sentence for screen readers. `tests/features/pip-acts.test.ts` checks that every strip has as many drawings as the code expects.

Keep the rules the others follow: one reaction per event, it never blocks a button, one still drawing when movement is off, no sound in Quiet Hours, and never a word about which login it is.
