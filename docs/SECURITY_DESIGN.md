# Security design

The Android 12+ evaluation build implements the first local vault. The [compatibility review](research/android-passwords.md) describes its trust boundaries and [verification record](IMPLEMENTATION_STATUS.md). Use fictional accounts during evaluation.

## Security boundary

Credential values and vault keys belong only in the security core and protected persistence adapters. The renderer, world simulation, global nonsecret state, route parameters, analytics, and logs receive no secrets. UI flows request a secret through a short-lived reveal operation and clear it when dismissed, copied, timed out, or the vault locks.

## Storage gate

Real credential persistence is disabled until a native build proves encrypted database support and protected key access. Startup must check for SQLCipher before using the database; Expo documents that SQLite may ignore `PRAGMA key` when SQLCipher is absent. A failed check must leave vault creation, import, and credential writes unavailable. The selected SDK 58 SQLCipher and key-handling findings are recorded in [expo security feasibility](research/expo-security-feasibility.md).

## Authentication and key lifecycle

For Android, SQLCipher uses a random 256-bit database key. A non-exportable Android Keystore key wraps the database key with AES-GCM. Each use needs an Android biometric or system device credential. A master password protects a separate AES-GCM recovery envelope with PBKDF2-HMAC-SHA256, 600,000 iterations and a 128-bit salt. New vaults require at least 7 Unicode code points with an uppercase letter, a lowercase letter, a decimal digit and a punctuation mark or symbol. A longer, unique phrase is recommended because the master password can independently unlock the vault. Recovery accepts the original password regardless of current setup rules. Envelopes are local and authenticated by role. The raw database key remains native. Sessions are cleared on manual lock, process destruction or five minutes away. External fills require a new verification even during that window.

All resident-authored secrets pass through the protected session and native storage. A serialized vault document crosses the local bridge during unlock and save. A lock drops JS session references and zeros the active native key. Runtime-managed string copies cannot be guaranteed erased. Autofill rechecks the destination and uses an OS-mediated result. The gallery is separate, unencrypted local app storage. Android network access, overlays, screenshots of the vault and backups are disabled in the distributed build.

## Further verification required for production

- Wrong-password rejection and tamper detection with the selected native crypto.
- Database inspection showing no plaintext credential values.
- SQLCipher availability check on each supported platform and build profile.
- Lock, background, biometric fallback, migration, and restore failure scenarios.
- Logs and state inspection confirming that secrets never enter the world engine or persisted nonsecret store.
