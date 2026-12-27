<a href="https://github.com/supertaku/Harpoc/releases/download/v0.13.0/Harpoc-v0.13.0-arm64.apk"><img src="assets/pocket/pip-legacy.png" alt="Download Harpoc for Android" width="108" align="right"></a>

# [⬇ Download Harpoc for Android](https://github.com/supertaku/Harpoc/releases/download/v0.13.0/Harpoc-v0.13.0-arm64.apk)

**v0.13.0 · [Release notes and checksum](https://github.com/supertaku/Harpoc/releases/tag/v0.13.0)**

Harpoc is a password manager that feels like a little pixel town. Every login is looked after by its own character, and Pip the owl fills it in when you sign in to apps and websites.

[![Pip hands a password to its character, fills in a sign-in page, guards the door and welcomes everyone home](docs/media/harpoc-preview.webp)](https://github.com/supertaku/Harpoc/raw/main/docs/media/harpoc-promo.mp4)

**[▶ Get the whole 50-second film](https://github.com/supertaku/Harpoc/raw/main/docs/media/harpoc-promo.mp4)** (9.7 MB) and turn the sound on. Pip has a lot to say.

> Your logins are locked on your phone, and Harpoc has no internet access. Removing the app removes your logins, so make a backup. See [Known limitations](docs/KNOWN_LIMITATIONS.md) too.

## What it does

- **Keeps your logins on your phone.** They're locked with your fingerprint, face or phone lock, plus a master password only you know.
- **Fills in passwords for you.** Pip peeks in from the side, checks it's really you, and writes it in with his quill, all without another tap. Tell him which app a login is for when you add it, or he asks the first time, then remembers.
- **Offers to save new logins** after you sign in, and to update a password when it changes.
- **Makes strong passwords** and copies them safely. A copied password clears itself after a minute.
- **Brings your passwords in** from Google, Bitwarden, Firefox, iPhone and others, all at once. They wait in **New arrivals**, Pip’s lab, next to the others from the same app. Dress them up, then drag each one to a door to give them a home.
- **Tidies up your notes.** Keep passwords in a notes app? Copy them, paste them in, and Pip makes a character for each. He spots the ones you already have.
- **Checks your passwords** for ones that are easy to guess, used twice or saved twice. Two logins that only look alike? Say so once, and Pip remembers.
- **Finds anyone.** Open **My logins** for a plain list, or search it and watch the right character come running. In town, the logo above someone's head says who they look after: 53 popular apps and Philippine banks are in.
- **Makes one locked backup file** that you can keep wherever you like, and brings it back on a new phone from the very first screen.
- **Guards the door.** Try the wrong master password and a very cross Pip wants to know: WHO ARE YOU!?
- **Gives you a Harpoc ID.** A card on a strap with your name, your places, passwords and notes, and how many days Pip has kept them safe. Swing it, throw it, turn it over.
- **Moves house.** Up to seven places, with a door to each one in Pip’s lab. Send anyone to another place from their own page. Don’t need a login any more? Drop them at the exit door. Pip asks first, then they walk out.
- **Shows you how.** Settings has **How do I…?**, with short steps and a little demo for the things that are hard to find.
- **Feels alive.** Characters slide, dine, play and joke with each other. 17 places, each on one screen, where everyone keeps a spot of their own. Also clothes, icons, sounds and Quiet Hours. Sounds and movement can both be turned off.

## Getting started

You need Android 12 or newer and a phone lock (PIN, pattern or password).

1. Open Harpoc and tap the lock. Pick a master password of 12 or more letters. A few words that make a silly picture work well. Write it down somewhere safe, because nobody can reset it for you.
2. Tap Pip's face in the corner, then **Add**, and type your first login, or tap **Many at once** to bring them in from another app or your notes.
3. Tap Pip at the top, then **Filling in passwords**, and follow the ticks. Android will ask you to choose Harpoc. Chrome has a switch of its own.
4. Tap Pip at the top, then **Lock and backup**, and make a backup. Removing Harpoc also removes your logins.

Notes should look like this, with an empty line between logins:

```text
Facebook
0912 345 6789
Blue-Mango-7
```

The first line is the app or website, then the email, username or phone number, then the password.

Bringing passwords in from another app uses a file that anyone could read. Harpoc offers to delete it for you when you finish. Pasted notes are cleared from the clipboard, but delete the note itself too.

On Android 7 to 11, Harpoc is only a preview (code `0109`). Nothing you type there is kept.

## Good to know about filling

- Harpoc fills sign-in screens in apps. Filling in Chrome is built in, but may not work everywhere. Some banking apps block every password manager. Open the login in Harpoc and copy it instead.
- Websites are matched by their real address, so a look-alike site never gets your login by itself. Pages without `https` are never filled.
- Harpoc never fills one-time codes, card numbers or sign-up forms, and never presses the sign-in button for you.
- A login with a secret question isn't filled in. You can still copy it.
- On some phones Android won't let the save screen open by itself. You'll see a short message, and the login waits a couple of minutes for you to open Harpoc.

## Around town

- Drag to look about and pinch to zoom. Walk off the edge to visit the next place.
- Hold a character to move them. Drop them on **Drop to delete** to say goodbye. Deleted logins wait in **Recently deleted** for 30 days.
- The sky follows your phone's clock.
- Tap the moon for Quiet Hours, or set a daily schedule in Settings.

## For developers

```sh
npm install
npm start
npm run typecheck
npm test
```

The town's artwork is bought from [LimeZu](https://limezu.itch.io/) and isn't in this repository. Without it, the app and tests still run with plain backgrounds.

| Read this | To learn about |
| --- | --- |
| [Architecture](docs/ARCHITECTURE.md) | How the app is put together, and the saved data |
| [Security design](docs/SECURITY_DESIGN.md) | Keys, encryption, backups and what they protect against |
| [Filling in passwords](docs/AUTOFILL.md) | When Harpoc offers a login, and when it never does |
| [Development](docs/DEVELOPMENT.md) | Commands, Android builds and device checks |
| [Artwork](docs/ASSETS.md) | Pictures, their rules and licences, and how Pip is made |
| [Known limitations](docs/KNOWN_LIMITATIONS.md) | What doesn't work or hasn't been tested |
| [Implementation status](docs/IMPLEMENTATION_STATUS.md) | What is built, test results and releases |
| [Project memories](docs/MEMORIES.md) | What the owner has decided, and ideas for later |
| [Glossary](GLOSSARY.md) | The words we use on screen and in code |
