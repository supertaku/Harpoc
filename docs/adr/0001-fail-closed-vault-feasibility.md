# Fail closed until native vault security is verified

Harpoc is a password manager, so the app must not persist real credentials until a native development build proves that encrypted storage and protected key access are active. The visual prototype may use fictional in-memory records while compatibility is unresolved. Expo SQLite can ignore the SQLCipher key pragma when the binary lacks SQLCipher, so runtime startup must verify `PRAGMA cipher_version` before opening any real vault. The final cryptographic path remains pending native compatibility research and a build.
