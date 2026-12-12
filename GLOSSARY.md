# Harpoc

Harpoc manages a person's service logins through an offline vault and represents each login as a resident in a shared visual community.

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
