# Threat model

Status: initial design, not a security assessment. The current Expo/Skia prototype handles no credentials or vault data; the controls below are requirements, not verified protections.

## Assets

- Master password, vault encryption keys, credentials, recovery codes, and encrypted backups.
- Account names, usernames, email identities, family and SSO relationships.
- Imported identity images and GIFs.
- Resident positions and community preferences.

## Threats

- A lost or borrowed device exposes an unlocked vault.
- A local attacker reads files, backups, logs, screenshots, or crash data.
- A malicious or malformed image causes unsafe parsing, excessive memory use, or app failure.
- A weak master password permits offline guessing against a stolen vault.
- A native build omits SQLCipher while the app assumes a key pragma encrypted the database.
- Backgrounding, lock, or navigation races leave a credential visible or copyable.
- A failed migration or restore damages the only local copy of the vault.

## Required controls

- Fail closed unless encrypted persistence and protected key access are verified in a native build.
- Derive and protect vault keys using vetted platform-compatible cryptography; do not log secrets or put them in renderer state, search indexes, or navigation parameters.
- Lock on timeout and backgrounding, revoke secret access, and clear sensitive in-memory state.
- Treat biometric unlock as access to an OS-protected key, with master-password fallback.
- Authenticate backup contents and validate a restore before replacing existing data.
- Validate and bound imported media dimensions, duration, frame count, file size, and decoder work.
- Keep the game world optional for credential retrieval through accessible search and list views.

## Assumptions and unverified risks

Harpoc has no server, cloud sync, or shared vault in this scope. A compromised operating system, malicious keyboard, memory inspection on a rooted device, and coercion are outside the protection provided by app-level encryption. No control listed above is verified until implemented and tested on supported native builds.
