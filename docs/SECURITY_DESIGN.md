# Security design

Status: requirements and trust boundaries are recorded; implementation is pending.

## Security boundary

Credential values and vault keys belong only in the security core and protected persistence adapters. The renderer, world simulation, global nonsecret state, route parameters, analytics, and logs receive no secrets. UI flows request a secret through a short-lived reveal operation and clear it when dismissed, copied, timed out, or the vault locks.

## Storage gate

Real credential persistence is disabled until a native build proves encrypted database support and protected key access. Startup must check for SQLCipher before using the database; Expo documents that SQLite may ignore `PRAGMA key` when SQLCipher is absent. A failed check must leave vault creation, import, and credential writes unavailable. The selected SDK 58 SQLCipher and key-handling findings are recorded in [expo security feasibility](research/expo-security-feasibility.md).

## Authentication and key lifecycle

The final KDF, key wrapping, vault key format, and biometric key access remain undecided pending native verification. The reviewed `react-native-libsodium` binding does not document mobile Argon2 password derivation, and Bitwarden's SDK does not document an Expo integration surface. Master-password recovery is local only. Biometric unlock may access a device-protected vault key and must fall back to the master password when the OS credential is unavailable or invalidated. Locking or backgrounding must revoke the vault session and clear secrets from application state.

## Verification required

- Wrong-password rejection and tamper detection with the selected native crypto.
- Database inspection showing no plaintext credential values.
- SQLCipher availability check on each supported platform and build profile.
- Lock, background, biometric fallback, migration, and restore failure scenarios.
- Logs and state inspection confirming that secrets never enter the world engine or persisted nonsecret store.
