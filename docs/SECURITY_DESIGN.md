# Security design

Harpoc keeps logins in an encrypted vault on an Android 12 or newer phone. **No outside expert has reviewed it.** [ADR 0001](adr/0001-fail-closed-vault-feasibility.md) left the moment for real logins to the owner, who asked on 2026-12-25 to stop calling Harpoc a test version.

## What we protect, and from whom

**Protect:** the master password, vault key, passwords, notes, secret answers and backups. Also names, usernames, and which apps and sites someone uses. Characters' positions and looks matter less.

| Threat | What Harpoc does |
| --- | --- |
| Someone picks up the phone | A fresh fingerprint, face or phone lock check opens the vault. It locks by hand, when the process ends, or after five minutes away. People can shorten that to one minute or right away. |
| Someone copies the app's files | The database is encrypted with a random 256-bit key. That key is stored only in wrapped form. |
| Someone guesses at a stolen backup | New master passwords need 12 or more characters. Guessing is slowed by 600,000 rounds of PBKDF2. |
| A build without real encryption | Harpoc checks for SQLCipher before touching the database, and refuses to continue without it. |
| A changed or damaged database or backup | Both carry integrity checks. A bad file is refused, never repaired or replaced silently. |
| A look-alike app or website | Apps are matched by signing certificate and websites by real domain. See [Filling](AUTOFILL.md). |
| Another password app offering to save the master password | Its box has no fill type, so Android never shows it to a filling service. |
| A crash or power cut while saving | Saves are transactions, and setup uses a temporary name until it is complete. |
| A secret left on screen or in the clipboard | Reveals end by themselves. Copies are marked sensitive and cleared after 60 seconds. |
| A harmful or huge picture | Pictures are limited in size. Stills are cropped to a square. |

**Outside what an app can stop:** a hacked phone or operating system, a spying keyboard or screen reader, someone reading memory on a rooted phone, being forced to unlock, and an app the person chooses to fill. Swapping in an older, genuine copy of the database is not detected either.

## Keys

1. The **database key** is 32 random bytes. It stays in Kotlin.
2. The **device envelope** is that key locked with AES-256-GCM by a phone key in Android Keystore. The phone key can't be exported, and each use needs a strong biometric or the phone lock.
3. The **master envelope** is the same database key locked with AES-256-GCM by a key made from the master password: PBKDF2-HMAC-SHA256, 600,000 rounds, random 16-byte salt.

Each envelope is tied to its role (`device` or `recovery`), so one can't stand in for the other. Both live in `vault-keys-v1` in the no-backup folder.

**Setup** first tests SQLCipher on a throwaway database. It then proves that Keystore refuses to work without approval. Only then does it create a vault.

**Changing the phone lock** can destroy the phone key. The master password still opens the vault. Harpoc then makes a new phone key under a second name (`harpoc.vault.1` or `harpoc.vault.2`) and drops the old one only after the new envelope is written. Cancelling leaves a working key alone.

**Changing the master password** needs a fingerprint or phone lock check first. The new envelope is tested before it is trusted, and the old one is put back if that test fails.

### Master password rules

New ones need 12 or more characters and can't be common, repeated or simple sequences. Older master passwords, from when the rule was seven characters with a symbol, still open the vault but must be changed before making a backup. Nobody can reset a master password, and it can't bring back deleted files.

## Database

Harpoc uses `net.zetetic:sqlcipher-android:4.22.0` with `androidx.sqlite:sqlite:2.7.0`. The older `android-database-sqlcipher` library is deprecated.

- Every connection checks `cipher_version` before reading the schema. After the key is set, it checks `cipher_status`, that page checksums (`cipher_use_hmac`) are on, and that the header is encrypted.
- The key uses SQLCipher's raw key format. It is never written into an SQL statement.
- Memory cleaning is on, temporary data stays in memory, and SQLCipher logging is off.
- Reads and writes run SQLCipher's integrity check and SQLite's `quick_check`. A missing or damaged database is never silently recreated, and SQLCipher's automatic delete of damaged files is turned off.
- The lab test covers reopening, updates, a wrong key, tampering, and a search for plain text in the files.

The check matters because SQLite ignores `PRAGMA key` without an error when SQLCipher is missing, and would then save plain text. `app.json` also turns on SQLCipher for Expo SQLite, but the vault does not use Expo SQLite.

Sources: [SQLCipher API](https://www.zetetic.net/sqlcipher/sqlcipher-api/), [Android integration guide](https://www.zetetic.net/sqlcipher/sqlcipher-for-android-community/), [Android binding](https://github.com/sqlcipher/sqlcipher-android), [Expo SQLite](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/), [Android Keystore](https://developer.android.com/privacy-and-security/keystore), [biometric sign-in](https://developer.android.com/identity/sign-in/biometric-auth), [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).

## While the vault is open

- The app holds the decrypted document in JavaScript memory. Locking drops it and fills the native key with zeros. JavaScript, Java and Kotlin text can't be reliably wiped, so copies may stay in memory for a while.
- Each fill or save asks for its own fresh check, even if the town is open. It gets its own short-lived copy of the logins and never opens the town.
- A secret question adds a step before showing a login. Three wrong answers mean a one-minute wait. It is a reminder to slow down, not extra encryption.

## Saving

- The typed login from another app stays in memory for at most two minutes. It is written only after a fresh check and a tap on Save.
- `revision` stops an old copy from overwriting a newer one.
- If the phone dies during a save, the next opening goes back to the last complete copy.
- A new app or site joins an existing login without a question only when the username and the password both match and the name fits. With another password, Harpoc shows the login it means and asks first. See the [same-login rule](ARCHITECTURE.md#the-vault).

## Backup

One file holds the vault document and imported pictures.

- It is encrypted with AES-256-GCM. Its key comes from the master password with PBKDF2-HMAC-SHA256, 600,000 rounds and a new salt every time. The header is protected too.
- Before offering to save, Harpoc opens the file it made and compares it. After writing, it reads the file back and checks its hash.
- **On a new phone** a backup can be opened from the first lock screen. The file and its master password are proven good before any key or database is made, so a wrong password or a cancel leaves nothing behind.
- After the master password changes, older files still need the earlier one. Harpoc says so until a new backup is made.
- A restore is opened and checked in full, then replaces everything in one step. A bad file never touches saved logins.
- Limits: 48 MB of pictures and 90 MB for the file.
- A wrong password and a damaged file give the same message, because the two can't be told apart.

## Password files

Other apps can only hand passwords over in a plain file that anyone can read. Harpoc keeps the time that file matters short.

- **Bringing in:** the person picks the file. Harpoc reads it once into memory, up to 5 MB and 2,000 rows, and never copies or logs it. Everything is saved in one step or not at all. An existing password is replaced only when the person chooses so, and the old one is kept. Harpoc then offers to delete the file and reminds about the bin and other copies.
- **Websites** from a file follow the same domain rules as typed ones. **Apps** are linked only when installed, using the certificate on this phone.
- **Taking out** needs the vault open, the master password and a warning first. The file is read back and checked. If that fails, it is deleted.
- A login behind a secret question is never compared out loud: Harpoc only says it is already here. The password check-up skips those logins too.

## Pasted notes

- Harpoc reads the clipboard only when someone taps **Paste**. The text goes to the list on screen, never to a file, a log or the town.
- After moving in, the clipboard is cleared if it still holds what was pasted. Anything copied since stays. The note itself stays in the other app, and Harpoc says so.
- Before it says to delete the note or the file, Harpoc names every login that did not come along.

## Wrong tries

Pip's "WHO ARE YOU!?" says nothing about the logins. It is counted in memory only and changes none of the limits: Android still decides how many fingerprints may fail, and each master password try still costs the full key work. In other apps' screens he never names a login.

## The app package

- The release has no internet or overlay permission, Android backup is off, and protected screens block screenshots and overlays.
- Only the lab package `com.harpoc.app.uievaluation.vaulttest` allows screenshots and logs fixed reason codes. Neither the codes nor the logs hold a name, username or password.
- The vault runs only in the evaluation and lab packages. The production package id is not enabled.
- Imported pictures are ordinary, unencrypted app files. People should not import private images.

## Still to do for safety

- An outside security review, and a private signing key instead of Android's shared debug key, with a plan for moving people over.
- Checks on more phones and Android versions: lock, background, fingerprint changes, upgrades and restores.
- A look through logs and saved files on a real phone to confirm no secret appears.
- A rule for detecting an older copy of the database, or a decision to accept that risk.
- For iOS: its own storage, keys and tests. Nothing there is built.

Options looked at and not used: [react-native-libsodium](https://github.com/serenity-kit/react-native-libsodium) (no password hashing on phones, not tested with React Native 0.88) and [Bitwarden's SDK](https://contributing.bitwarden.com/architecture/sdk/) (meant for Bitwarden's own apps).

## Licences

SQLCipher Community Edition is BSD-style and its notice must ship with the app. Keep [the SQLCipher licence](licenses/sqlcipher.txt), [the Android binding licence](licenses/sqlcipher-android.txt) and [Apache 2.0](licenses/apache-2.0.txt), which covers AndroidX SQLite and Android source. SQLite and LibTomCrypt are public domain. The domain list is under MPL 2.0 and carries its notice inside the file.
