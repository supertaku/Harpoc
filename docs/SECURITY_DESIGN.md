# Security design

The Android 12+ evaluation build implements the first local vault. The [compatibility review](research/android-passwords.md) describes its trust boundaries and [verification record](IMPLEMENTATION_STATUS.md). Use fictional accounts during evaluation.

## Security boundary

Credential values and vault keys belong only in the security core and protected persistence adapters. The renderer, world simulation, global nonsecret state, route parameters, analytics, and logs receive no secrets. UI flows request a secret through a short-lived reveal operation and clear it when dismissed, copied, timed out, or the vault locks.

## Storage gate

Real credential persistence is disabled until a native build proves encrypted database support and protected key access. Startup must check for SQLCipher before using the database; Expo documents that SQLite may ignore `PRAGMA key` when SQLCipher is absent. A failed check must leave vault creation, import, and credential writes unavailable. The selected SDK 58 SQLCipher and key-handling findings are recorded in [expo security feasibility](research/expo-security-feasibility.md).

## Authentication and key lifecycle

For Android, SQLCipher uses a random 256-bit database key. A non-exportable Android Keystore key wraps the database key with AES-GCM. Each use needs an Android biometric or system device credential. A master password protects a separate AES-GCM recovery envelope with PBKDF2-HMAC-SHA256, 600,000 iterations and a 128-bit salt. New master passwords need at least 12 characters and must not be common, repeated or simple sequences. This replaced the earlier seven-character symbol rule because a backup file can be guessed at offline. Older master passwords still open the vault, but must be changed before a backup can be made. After recovery with the master password, a new phone key replaces a destroyed one. Recovery accepts the original password regardless of current setup rules. Envelopes are local and authenticated by role. The raw database key remains native. Sessions are cleared on manual lock, process destruction or five minutes away. External fills require a new verification even during that window.

All resident-authored secrets pass through the protected session and native storage. A serialized vault document crosses the local bridge during unlock and save. A lock drops JS session references and zeros the active native key. Runtime-managed string copies cannot be guaranteed erased. Autofill rechecks the destination and uses an OS-mediated result. The gallery is separate, unencrypted local app storage. Android network access, overlays, screenshots of the vault and backups are disabled in the distributed build.

## Filling, saving and backup

- **Matching.** An app matches by package and signing certificate. A website matches by registrable domain, using a bundled public suffix list, only when a browser on the pinned certificate list reports an https address. Any other claimed address is shown as unverified and never matched or remembered.
- **Saving.** Android first asks whether to save. The typed login stays in process memory for at most two minutes. Harpoc writes it only after a fresh lock check and a second confirmation on its own protected screen.
- **One writer at a time.** The vault document carries a revision number. An outdated write is refused, then reloaded, so a login saved from another app is not overwritten by the open town.
- **Interrupted saves.** If the phone dies in the middle of a save, the next opening puts the last complete copy back. Setup builds the database under a temporary name and renames it when complete, so a setup that was cut short can simply be done again.
- **Reused passwords.** A new app or site is joined to an existing login only when that login has no app or site yet and its name matches. Otherwise Harpoc offers a separate login, so one update can't replace another account's password.
- **Same checks on both sides.** Kotlin and TypeScript validate the document against shared good and bad samples in `tests/vault-samples`.
- **Backup.** One file holds the vault document and imported pictures, encrypted with AES-256-GCM under a PBKDF2-HMAC-SHA256 key (600,000 rounds, new salt every time). The header is authenticated. The file is decrypted and compared before Harpoc offers to save it, then read back and hashed after writing. A restore is fully checked before one atomic replacement.
- **Clipboard.** Copies are marked sensitive and cleared after 60 seconds while the process is alive.
- **Laboratory package.** Only `com.harpoc.app.uievaluation.vaulttest` allows screen capture and writes a fixed reason code to the log. Neither contains a name, username or password.

## Further verification required for production

- Wrong-password rejection and tamper detection with the selected native crypto.
- Database inspection showing no plaintext credential values.
- SQLCipher availability check on each supported platform and build profile.
- Lock, background, biometric fallback, migration, and restore failure scenarios.
- Logs and state inspection confirming that secrets never enter the world engine or persisted nonsecret store.
