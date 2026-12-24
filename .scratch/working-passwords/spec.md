# Passwords and autofill that work

Status: ready-for-human

Source: the improvement plan approved by the owner on 2026-12-24 (Part 1). Made-up logins only.

## What is wrong in 0.6.2

- Nothing is offered on websites, in apps that were not linked by hand, or on forms with one unfamiliar box, and nothing says why.
- Each login can fill in only one app.
- After a phone-lock reset the master password opens Harpoc, but autofill stays broken because the phone key is never replaced.
- Autofill and the app both write one whole document, so either could overwrite the other.

## Saved format, version 2

```
{ version: 2, revision, friends, rooms, records, links, nextId }
friend.deletedAt?   when it was moved to Recently deleted (ms)
links: [[id, { portrait, apps: [{ packageName, label, signers }], sites: ["example.com"] }]]
```

- `revision` rises by exactly one per save. The store compares it with the stored document inside the same transaction (version 1 and `{}` count as 0). A save answers saved, stale or failed. Stale reloads with the key already held. The app also checks when it returns to the front. The database schema stays at 1.
- `sites` holds a lower-case ASCII host with a dot. Never a path, port or full address. The saved-file check looks at shape only: a later domain list must never stop saved logins from opening.
- An app appears once per login. Several logins may share an app or site.
- Links on notes, blank characters and logins with a question are invalid. Links on deleted logins are kept so restoring works, but are never used. Empty `apps`, `sites` and `portrait` are valid.
- Deleted characters are filtered when shown or offered, not in the stored list, because places are stored by position.
- Version 1 is converted in memory on opening and written as version 2 on the first save. A failed conversion changes nothing.
- Kotlin checks raw JSON types, because Android's `getInt("1")` converts silently, and edits the parsed document in place so unknown-to-Kotlin looks survive. It can also read and convert version 1, since a fill may happen before the app is opened.
- TypeScript and Kotlin run the same good, bad, repairable and version 1 sample files in `tests/vault-samples/`.

## When a fill is offered

1. The phone is unlocked and something is saved.
2. The screen holds a sign-in form. Unrelated boxes are ignored; any one-time code, card, sign-up or password-change signal still stops the offer.
3. The offer carries no account names. The list opens only after a fresh fingerprint or phone lock check.

Likely matches come first: same app and same signing certificate, or same site. Any other login can be searched for and needs an explicit "Use in this app?" step that names the app or site. Remembering is a separate choice.

## Websites

- A site address counts only when the screen belongs to a known browser, checked by package and signing certificate, and the address is https.
- Web content inside any other app gets no likely match, not even that app's own login. A person can still search and pick by hand after a warning. Harpoc never offers to remember that choice.
- Browsers, known or not, are never stored in `apps`.
- All fields filled must come from one address. Mixed addresses on one screen fill nothing.
- Matching lives only in Kotlin and is reached from TypeScript over the bridge. It uses the public suffix list including its private section (MPL-2.0, notice kept beside the file).
- Domains are compared after that list is applied: `a.example.com` matches `example.com`; `example.com.evil.net`, `myexample.com` and `other.github.io` do not.

## Never filled

Look-alike sites, http pages, re-signed apps, one-time codes, card forms, sign-up and password-change forms, Harpoc itself, Android system screens.

## Gates to change together

`VaultAccess.linked`, `select` and `save`, `CallingAppInfo.trusted`, `InstalledAutofillApps.matches`, `loginFields`, `VaultFill.offer`, `VaultFillActivity.onCreate`, `valid()` in `choose`, and the `deliver` branch. Prepare the fill before saving a remembered link, because saving ends the current selection. A failed link save never cancels the fill.

## Replacing the phone key

Create the new key under a new name and switch only after the new envelope is written. Cancelling must leave a working key alone.

## Saving

`onSaveRequest` keeps the typed login in memory only, for two minutes at most, and opens a protected screen. Nothing is written before a fingerprint check and a tap on Save. "Update password?" appears when the same username is already saved for that app or site.

## Checks

Shared samples, domain and look-alike tests, form tests, stale-revision tests, a real 0.6.2 vault (linked login, question login, note, custom picture, second place) upgraded in place, and the fill grid in `docs/IMPLEMENTATION_STATUS.md`.

## How filling feels, start to finish

Requested by the owner on 2026-12-24: Pip appearing from the side should be lovely and interactive, as if talking to the person, and so should the filling animation and the whole flow.

1. **Suggestion:** Pip's face and "Fill with Harpoc" beside the box or in the keyboard.
2. **Hello:** the app stays visible behind. Pip leans in from the edge, breathes and blinks, and speaks in a bubble that names the app or site. Tapping Pip gets a wobble and a new line.
3. **Check:** Android's own fingerprint or phone lock screen.
4. **Choose:** logins slide in as characters. Pip comments on likely matches, on nothing found, and on anything risky.
5. **Delivery:** the chosen character hops, then the username and password travel as two sealed envelopes to the real boxes on the screen behind. Never show the password.
6. **Done:** a short cheer and sound, then Harpoc gets out of the way.
7. **Trouble:** Pip says in plain words what happened and what to do.

The delivery takes under a second. With animations removed in the phone's settings, it fills straight away. Sounds follow Harpoc's own switch and the phone's silent mode.
