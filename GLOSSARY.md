# Harpoc

Harpoc manages a person's service logins through an offline vault and represents each login as a character in a small pixel town.

This glossary has two layers. **On screen** are the only words people see. The other sections define the precise terms used in code, specs and decisions. Never show a term from the second layer in the app; `src/copy.ts`, `strings.xml` and `tests/features/wording.test.ts` enforce this.

## On screen

| Word people see | What it means | Never show |
| --- | --- | --- |
| **Character** | The little person who looks after one login or note | resident, friend, keeper, avatar |
| **Place** | Somewhere characters live: Home, the café, the library | space, area, district, scene |
| **Login** | A username and password for one app or website | credential, record, account entry |
| **Your logins**, or **Harpoc** | Everything saved | vault |
| **Icon** and **sticker** | The picture and the small coloured sign on a character | badge, marker |
| **Call over** | Bring a character to you | summon |
| **Fingerprint or face** | Android's own check | biometrics |
| **Fill in this app** | Harpoc types the login for you | link app, autofill target |
| **Master password** | The one password that opens Harpoc without the phone lock | vault key, passphrase |
| **Backup** | One locked file with everything in it | export, archive |
| **Bring passwords in** | Read the file another app made, or logins pasted from notes, and move them in | import, CSV |
| **Paste my notes** | Copy logins from a notes app and let Harpoc make a character for each | import, parse |
| **Twins** | The same login saved twice | duplicate |
| **Take your logins out** | Save an ordinary, unlocked file for another app | export |
| **Password check-up** | Finds passwords that are easy to guess or used twice | audit, health score |
| **How do I…?** | Questions with short steps and a little demo | tutorial, FAQ, documentation |
| **Pip** | The owl who speaks for Harpoc | assistant, bot |

## Language

**Account**:
A login at a service, identified by its service and username or email. An **Account** has a **Credential** and may have a **Resident**.
_Avoid_: profile, resident

**Credential**:
The secret or authentication material used to access an **Account**, such as a password or recovery code.
_Avoid_: account, login

**Email identity**:
An email address used as an identity across one or more **Accounts**. Sharing an email identity does not imply shared credentials or single sign-on.
_Avoid_: email account

**Authentication method**:
A way to authenticate an **Account**, such as an independent password or a single sign-on relationship.
_Avoid_: credential (when referring to the method rather than the secret)

**SSO relationship**:
An explicit relationship in which an **Account** relies on a provider **Account** for sign-in. It does not copy the provider's **Credential** into the dependent account.
_Avoid_: linked account (unless the relationship is identified)

**Family**:
A visual grouping of residents and identities chosen by the user. Membership does not grant access to credentials.
_Avoid_: shared vault

## Community

**Scene**:
A distinct walkable area of the Community. A Resident appears in one Scene at a time; moving between Scenes does not change its Account or Family.
_Avoid_: home, when referring to a Scene (a home is one possible place within the Community)

**Resident**:
The in-world character representing one **Account**. Its movement and appearance contain no credential values.
_Avoid_: avatar (when referring to the account-to-character relationship)

**Appearance**:
The visual configuration assigned to a **Resident**, including its body, clothing, accessories, colors, and identity image.
_Avoid_: profile

**Identity image**:
An image or supported animation shown with a **Resident** to help identify its **Account**.
_Avoid_: credential image

## Security

**Vault**:
The locally encrypted collection of accounts, credentials, relationships, appearances, and associated data.
_Avoid_: database (when referring to the user's protected collection)

**Vault session**:
An unlocked period during which authorized app code can access vault data. Locking ends that access and clears secret-bearing in-memory state.
_Avoid_: login session

**Device envelope**:
The vault key locked by a hardware-held phone key that needs a fresh fingerprint, face or phone lock check each time.

**Master envelope**:
The same vault key locked by a key made from the master password. It repairs the **Device envelope** when the phone lock changes.

**Fill target**:
An app identified by package and signing certificate, or an https website identified by its registrable domain in a verified browser, where a **Credential** may be filled.
_Avoid_: linked app (a login can have several targets)

**Recently deleted**:
Logins and notes kept for 30 days after deletion. They are never filled, searched or listed.
