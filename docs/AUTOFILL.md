# Filling in passwords

Harpoc fills logins in Android apps and websites. Android doesn't promise access to every sign-in screen, and one app can use different screens for email, phone and web sign-in. So "Harpoc works with this app" is only true for the version and sign-in method that was tested.

## Two ways in

- **[Android autofill](https://developer.android.com/identity/autofill/autofill-services).** The app or browser shows boxes, and Android asks Harpoc for a suggestion. Harpoc needs Android 12 so that Android [does not keep the result](https://developer.android.com/reference/android/view/autofill/AutofillManager#EXTRA_AUTHENTICATION_RESULT_EPHEMERAL_DATASET).
- **[Credential Manager](https://developer.android.com/identity/sign-in/credential-provider)**, Android 14 and newer. The app asks for a password directly. Harpoc answers ordinary apps only, checks the caller again at the end, and lets a choice expire after a minute. Passkeys and "Sign in with…" accounts are not supported.

The phone's owner must choose Harpoc in Android's settings. Harpoc can open that page but can't switch itself on. Chrome has its own switch, "Autofill using another service", and needs version 135 or newer.

## When Harpoc offers

1. The phone is unlocked and something is saved.
2. The screen has a sign-in form. Unrelated boxes are ignored.
3. The suggestion says only "Fill with Harpoc". It carries no name or count. Nothing is looked up before a fresh fingerprint or phone lock check.

**One account is one login.** A login belongs here when it is connected to the same app with the same signing certificate, or to the same website. After the check:

| Logins that belong here | What happens |
| --- | --- |
| One | Pip fills it in at once. No question, no list |
| Several accounts | The person picks one, and it is filled in at once. The password page that follows uses the same one |
| None yet | The person picks from all logins. Harpoc names the app or site and asks whether to remember it. From then on it is the first case |

The same username and password saved twice counts as one. Tapping the suggestion again in the same boxes within two minutes means the first login wasn't the right one, so then the list opens. A suggestion can be tapped more than once, but it belongs to one app and its boxes, ends after three minutes, and needs a new lock check each time. After those three minutes Pip asks to close the page and open it again, because Android makes a new suggestion only then.

A login can also be connected before the first sign-in. New login offers installed apps that sound like its name, and websites can be typed. Both are optional.

A login chosen this way can be used for 90 seconds. The screen is read again before anything is filled.

## Reading the form

Harpoc uses the app's own hints first. Without hints, it looks at the box type, label, resource name and nearby words. It never reads what is already typed to guess which box is the password. Username and password fill together only when they clearly belong to one form. Two-step sign-ins need two fills.

If Harpoc isn't sure, it offers nothing. Some real sign-in screens will be missed because of this.

**Never filled:** one-time codes, PINs, cards, sign-up and password-change forms, pages without https, look-alike sites, apps with a different signature, Harpoc itself and Android's own screens. Logins with a secret question, notes and deleted logins are left out too. A login without a username fills only the password, and is left out of Android 14's own sign-in list, which needs one. Harpoc never presses the sign-in button. It does not use accessibility access, overlays or clipboard watching.

## Websites

- An address counts only when a **known browser** reports it and it is **https**. Known browsers are checked by package name and certificate against a list built into the app.
- Domains are compared with a built-in [public suffix list](https://publicsuffix.org/list/), including its private part. `a.example.com` matches `example.com`. `example.com.evil.net`, `myexample.com` and two different `github.io` sites do not match.
- A web page inside another app gets no likely match, not even that app's own login. A person can still pick a login by hand after a warning, and Harpoc won't offer to remember it.
- Browsers are never saved as an app for a login.
- All boxes must come from one address. A screen that mixes addresses fills nothing.
- Matching happens only in Kotlin. The app asks through the bridge.

## Apps

A login is tied to an app's package and signing certificate, never to its name or icon, which are easy to copy. If the app returns with another signature, it must be chosen again. See [Android's guidance](https://developer.android.com/reference/android/service/autofill/AutofillService).

## Saving from other apps

Android asks first. Harpoc then shows its own screen, checks the person and saves. "Update password?" appears when the same username is already saved for that app or site. Android 14 may refuse to open the save screen over some apps. The login then waits in memory for up to two minutes and is offered when Harpoc opens.

## How it should feel

Pip leans in at the top of the screen and names the app or site. Android's fingerprint check opens at the bottom, so both can be read together. Pip writes the login in with a quill while the real boxes light up, and Harpoc gets out of the way. Only when there is something to choose does he come down next to the list. The password is never shown, and Pip's page always has the same three wavy lines, so it says nothing about the length. The writing takes under a second, his goodbye about one more, and both are skipped when animations are off. When something goes wrong, Pip says what happened and what to do next.

## Code to change together

A change to who may be filled touches all of these: `VaultAccess.select`, `current` and `write`, the caller check in `HarpocCredentialProvider`, `InstalledApps`, `matchLoginFields`, `readSignIn`, `VaultFill`, `VaultFillActivity` and `LoginPicker`. Prepare the fill before saving a remembered choice, because saving ends the current choice. A failed save must not cancel the fill.

To refresh the domain list, run `node scripts/vault/domain-rules.mjs`. For testing, see [Development](DEVELOPMENT.md#autofill).
