# Expo security feasibility

Research date: 2026-12-11

## Findings

### Expo target

Expo SDK 58 is the latest stable SDK listed by Expo on the research date. It shipped on October 15, 2026 with React Native 0.88. The SDK 58 version table lists React 19.3 and Node 22.13 as the minimum; the available Node 26.13 runtime clears that minimum. Expo's versioned docs recommend `expo-router ~58.0.35`, `expo-sqlite ~58.0.18`, `expo-secure-store ~58.0.4`, `expo-local-authentication ~58.0.3`, and Skia 2.14.0. Use `npx expo install` to resolve the SDK-matched versions when package registry access is available. [Release history](https://expo.dev/sdk), [SDK 58 release](https://expo.dev/changelog/sdk-58), [SDK compatibility table](https://docs.expo.dev/versions/v58.0.0/), [Router](https://docs.expo.dev/versions/v58.0.0/sdk/router/), [SQLite](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/), [SecureStore](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/), [LocalAuthentication](https://docs.expo.dev/versions/v58.0.0/sdk/local-authentication/), [Skia](https://docs.expo.dev/versions/v58.0.0/sdk/skia/).

### SQLCipher path

`expo-sqlite` documents SQLCipher support for Android and iOS through its config plugin and a custom native build. Expo Go is not sufficient. A dangerous failure mode is documented: if SQLCipher is absent, `PRAGMA key` is ignored without an error and SQLite may create an unencrypted database. Harpoc must query `PRAGMA cipher_version` immediately after opening a database and refuse all schema access and writes when it returns no row. Set the key before migrations or other database operations, and repeat the key setup for each connection. Expo's SQLite guidance notes that PRAGMA values cannot use ordinary bind parameters, so key input must use a fixed, documented SQLCipher key format rather than arbitrary string interpolation. [Expo SQLite SQLCipher guidance](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/), [Expo SQLite native configuration guidance](https://github.com/expo/expo/blob/main/packages/expo-sqlite/skills/expo-sqlite/references/web-and-config.md).

SQLCipher's passphrase mode derives key material with PBKDF2-HMAC-SHA512; its documented default is 256,000 iterations. That is a database passphrase KDF, not a complete vault design. Harpoc still needs a documented master-password policy, key lifecycle, lock behavior, backup key derivation, and tests against the exact SQLCipher build. [SQLCipher design](https://www.zetetic.net/sqlcipher/design/), [SQLCipher key material](https://www.zetetic.net/sqlcipher/database-key-material/).

The SQLCipher Community Edition has a BSD-style license that requires its license and copyright notice in the app or user-accessible documentation. The exact Expo-bundled dependency license notices still need to be checked in the resolved package tree before distribution. [SQLCipher licensing](https://www.zetetic.net/sqlcipher/license/).

### Key storage and biometrics

Expo SecureStore uses Android Keystore-backed encrypted preferences and iOS Keychain. Its `requireAuthentication` option binds access to operating-system authentication, but this behavior must be tested in development/release builds on real devices. Expo documents that Face ID through LocalAuthentication and SecureStore's authentication option cannot be fully tested in Expo Go. SecureStore values protected by biometric enrollment can become unreadable when biometric settings change; Android data is removed on uninstall, while iOS Keychain data may remain after reinstall with the same bundle ID. SecureStore must not be the only recovery path for irreplaceable vault data. [SecureStore](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/), [LocalAuthentication](https://docs.expo.dev/versions/v58.0.0/sdk/local-authentication/).

`expo-local-authentication` provides an authentication prompt. A successful prompt alone does not prove that a vault key was released by a protected keystore item. Biometric unlock should authorize access to a random vault key stored through SecureStore's `requireAuthentication` option, while master-password unlock remains available. Test key invalidation, cancellation, device lockout, and fallback on both platforms.

### Cryptographic library and established vault core

`serenity-kit/react-native-libsodium` documents iOS, Android, web, and Expo development-client support, and its repository declares MIT licensing. Its latest listed release is 1.7.0 from February 9, 2026; the release notes cite React Native 0.83, and the example project uses 0.83.1. SDK 58 uses React Native 0.88, so compatibility with Harpoc's target is unverified. The project also says it exposes only a subset of libsodium. Its README marks `crypto_pwhash` as available only for the React Native web Sumo loader, so Argon2 password derivation is not documented for its iOS/Android bindings. It may be evaluated for native authenticated-encryption primitives, but it is not yet a verified password-KDF solution. [Repository and Expo instructions](https://github.com/serenity-kit/react-native-libsodium), [release history](https://github.com/serenity-kit/react-native-libsodium/releases), [package license](https://github.com/serenity-kit/react-native-libsodium/blob/main/LICENSE).

Bitwarden's SDK is a useful comparison point, but its maintainers describe it as an internal SDK for Bitwarden clients. It uses Kotlin and Swift bindings for mobile and WebAssembly bindings for JavaScript/TypeScript. I found no supported Expo React Native integration surface, so it is not a drop-in local vault core for Harpoc. SQLCipher remains only a persistence primitive; choosing it does not supply the rest of a password manager's key and session design. [SDK architecture](https://contributing.bitwarden.com/architecture/sdk/), [language bindings](https://contributing.bitwarden.com/architecture/sdk/language-bindings/).

## Recommended implementation gate

Use an Expo development build with SQLCipher enabled and a narrow vault-storage interface. Do not enable real credential writes until all of these checks pass on the target native platforms:

1. `PRAGMA cipher_version` is present before any schema query or write; absence fails closed.
2. A wrong master password cannot open the database, and a database file inspection finds no known plaintext test secrets.
3. The selected native KDF and authenticated-encryption APIs are available on both platforms and pass official vectors plus app-level wrong-key and tamper tests.
4. Lock, backgrounding, biometric cancellation, biometric enrollment changes, and master-password fallback do not leave a usable vault session.
5. SQLCipher and all bundled/transitive crypto license notices are recorded for release.

Until then, ship only a visual prototype with fictional in-memory data. Do not substitute Expo Go or plaintext storage for these native checks.

## Environment evidence and limits

This note is based on documentation and repository metadata review, not a native build or cryptographic test. The parent environment reports Node 26.13 but no Java, Android SDK/ADB, EAS CLI, or npm registry access. Android and iOS runtime compatibility, SQLCipher availability in a built binary, biometric key behavior, release artifacts, dependency advisories, and exact resolved license notices remain unverified.
