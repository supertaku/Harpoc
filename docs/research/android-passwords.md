# Android passwords and app compatibility

Harpoc can act as a password manager for compatible native apps. Android does not guarantee access to every login screen. This matters even within the same app because email, phone, browser redirects, saved sessions and single sign-on can each use different UI.

## Two Android entry points

- [Android Autofill](https://developer.android.com/identity/autofill/autofill-services) lets a selected provider suggest a dataset when an app exposes fields. Harpoc requires Android 12 for [ephemeral authenticated results](https://developer.android.com/reference/android/view/autofill/AutofillManager#EXTRA_AUTHENTICATION_RESULT_EPHEMERAL_DATASET). The initial suggestion has no values. A protected prompt identifies the package, verifies the user and lets them choose a resident. A username and password can travel together only when both belong to a single unambiguous form. A multi-step form needs another request.
- [Credential Manager providers](https://developer.android.com/identity/sign-in/credential-provider) are supported from Android 14. Apps that explicitly request a password can receive a password credential without exposing individual text fields. Harpoc returns a locked authentication action for a recognized native caller. After verification, Android can display matching entries. The final request must still match the caller, signature, option type and any allowed usernames. Entries expire after a minute. No automatic selection, passive save requests, passkeys or federated credentials.
- Selecting a password manager is the device owner's decision. An app can open Android settings and ask to be enabled. It cannot silently replace Google's service. Provider visibility and settings labels vary by Android build.

## Matching and exclusions

Harpoc binds a resident to the installed app selected by the user and its current signing certificates. Confirm the publisher before linking. A display name or icon is easy to mimic. Reinstallation with an unexpected signer requires relinking. A Keystore HMAC of the package and signer set is a discovery hint. The encrypted record is authoritative. Matching rechecks the target before returning a credential. See [Android package and web security guidance](https://developer.android.com/reference/android/service/autofill/AutofillService).

The matcher uses autofill hints first. If those are missing it considers native input type, field labels, resource names and form context. It never reads existing text to infer a password. Android can query before focus and append a passwordAuto hint. Tests cover native phone, username and email identifiers, single-step and multi-step passwords, ambiguous forms, registration, password changes, PINs and one-time codes. Rejecting uncertain forms can produce false negatives.

[Apps can exclude views](https://developer.android.com/identity/autofill/autofill-optimize) or use a custom UI with no accessible autofill structure. WebViews, browser origins, accounts with extra questions, notes and unsupported sign-in methods are excluded. Website support would require separately verified domain bindings, including Digital Asset Links. No accessibility scraping, clipboard watching, overlays, account automation or login submission.

## Storage and authentication

The [SQLCipher adapter](android-sqlcipher.md) stores the complete versioned vault document under Android's no-backup directory. The raw key is 32 random bytes. A non-exportable [Android Keystore key](https://developer.android.com/privacy-and-security/keystore) wraps it using AES-GCM. [Auth-per-use](https://developer.android.com/identity/sign-in/biometric-auth) requires a strong biometric or the system device credential for each protected operation. The app checks that an unapproved decrypt fails. A separate AES-GCM envelope supports master password recovery with a random 16-byte salt and PBKDF2-HMAC-SHA256 at [600,000 iterations](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). No public code opens either envelope.

Returning to the town within five minutes can preserve its open session. Each external fill requires fresh verification and a positive selection. A request never unlocks the town. Closing the process loses the open session. Reopening needs authentication. Device lock changes can invalidate the Keystore key. Keep your master password separately. A master password cannot restore deleted files or recover a lost device. Photos are ordinary app files and should be non-sensitive.

The evaluation APK is for fictional accounts. Android-specific native verification, unit and fixture checks cannot replace a security audit, migration and backup testing or a private production signing key. The JavaScript session and native password provider necessarily hold decrypted values while in use. Managed strings cannot be reliably zeroed. A hostile OS, compromised keyboard, screen reader or an app the user deliberately fills can still obtain sensitive inputs. The integrity checks cannot detect rollback to an older valid database.

## Reproducing the compatibility check

Use the [separate test client](../../tests/evaluation/autofill-fixture) with fictional details. Choose Harpoc in the disposable device's password settings. From a saved resident select Link app and verify the test client package. Launch the client afresh. Check cancel, biometric verification, account choice, both fields, process restart, lock, unlink and deletion. Launch with an optional mode extra of unhinted, username-only, password-only, phone, signup, ambiguous or otp. Android 14+ also has a Credential Manager request button. Only boolean completion status is needed.

A fixture pass proves the integration on that device and client. For Facebook, Instagram and TikTok, separately verify the exact installed version and login method with a dedicated test account before making a compatibility claim. The standard native password form is the target. A Google sign-in button, an OTP, a hosted page or a passwordless flow is a different target.
