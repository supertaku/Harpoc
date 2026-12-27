# Known limitations

What Harpoc can't do, and what hasn't been checked.

## Safety of your logins

- No outside expert has checked the security. The app is signed with Android's shared debug key, so only install Harpoc from [its releases page](https://github.com/supertaku/Harpoc/releases).
- There is no cloud sync. If the phone is lost or Harpoc is removed, only a backup file can bring logins back.
- A backup is only as strong as its master password. Nobody can reset that password.
- Imported pictures are ordinary, unencrypted files inside the app. Don't use private ones. A picture removed from the collection stays while a saved character uses it. Unused files are cleaned up at the next unlock.
- An older genuine copy of the database, put back by someone with deep access to the phone, would not be noticed.
- Files for bringing passwords in or taking them out are ordinary, readable files. Harpoc offers to delete the one you brought in, but a copy may remain in the phone's bin, downloads or cloud folder.
- Bringing passwords in keeps the name, username, password, website and note. Two-step codes, passkeys, bank cards and attached files don't come along.
- Pasted notes stay in your notes app until you delete them there, and some keyboards keep their own copy of what you copied.
- Harpoc understands notes written as name, username, password on separate lines. Anything it can't read is shown and left out.
- A login without a username isn't offered in Android 14's own sign-in list. It still fills the usual way.
- The check-up works on the phone only. It can't tell whether a password was leaked on the internet.
- If another password app is chosen on the phone, Android 14 may let it offer to save a login while you type it into Harpoc. Nothing is saved unless you agree. The master password box is never offered.
- Android 7 to 11 gets a preview only. It keeps nothing.

## Filling

- Some apps block password managers or use their own sign-in screens. Copy the password instead. The clipboard clears after a minute, but only if Harpoc is still running.
- Harpoc offers nothing when it isn't sure which box is which.
- Filling websites in a current Chrome has not been tested on a real phone. Chrome needs version 135 or newer and its own switch turned on. Other browsers have their own rules.
- Real social and banking apps have not been tested.
- Android 14 may stop the save screen from opening over apps made for Android 14 or newer. This was seen on the September 2023 build. The login waits in memory for two minutes and is offered when Harpoc opens. The short reminder appears only if Harpoc may send notifications.
- Pages inside other apps can be filled by hand but are never matched or remembered.

## Pip and sounds

- Pip shouts at a finger or face Android doesn't know, and at a wrong master password. Android may not tell apps about a wrong phone PIN, so he may stay quiet then.
- Sounds follow the media volume. They rest on silent, on Do Not Disturb and, unless you choose otherwise, on vibrate.

## Town

- Characters can overlap for a moment or walk behind trees.
- Seven places with 12 spots each hold 84 characters. Any others stay in New arrivals, where filling and searching work the same.
- A crowded place or many moving pictures may be slow on older phones. A full New arrivals lab is the heaviest one, and its speed on a real phone hasn't been measured.
- Without the private LimeZu pictures, a build shows plain backgrounds.

## Not checked yet

- Phones other than the ones listed in [Implementation status](IMPLEMENTATION_STATUS.md), and Android versions after 14 with the vault.
- Screen readers, large text and touch comfort on a real phone.
- Smoothness over time, memory on low-end phones, and battery use. Only short samples exist.
- iOS. There is no iOS build.

## Before a public release

- LimeZu needs to confirm that a public app may include the set of mix-and-match characters. The exact versions of the bought packs are unknown. See [Artwork](ASSETS.md#licence-and-credit).
- `npm audit` last reported three moderate warnings through `expo → @expo/fingerprint → minimatch 10.2.6`. The suggested fix moves back to Expo SDK 52, which doesn't fit this app.
