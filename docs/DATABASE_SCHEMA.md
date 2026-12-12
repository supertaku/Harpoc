# Database schema plan

Status: planned only. No database schema, migration, repository, or credential persistence code exists in the repository. The SQLite package is installed and SQLCipher is enabled in Expo configuration, but the encrypted native runtime has not been verified. M11 remains blocked until the native vault security gate passes.

## Planned logical entities

These entity names and purposes come from the Master Implementation Plan. They are not implemented tables, and this document does not assign column names, identifiers, indexes, or relationship cardinalities.

| Entity | Planned purpose |
| --- | --- |
| Accounts | Service and account metadata. |
| Credentials | Protected account secrets. |
| Email identities | Shared digital identities. |
| Authentication methods | Supported methods for an account. |
| Account relationships | Explicit SSO dependencies. |
| Families | Visual group definitions. |
| Residents | Account-to-character mappings. |
| Appearances | Character configurations. |
| Media assets | Protected media references. |
| World state | Persistent community preferences. |
| Vault metadata | Versioned security configuration. |

The plan calls for foreign keys, uniqueness constraints, transaction boundaries, versioned migrations that preserve user data, and safe failure when an upgrade cannot complete. Meaningful world state should persist without writing every animation frame. Recovery must account for interrupted writes, missing media, and unavailable asset references.

## Security and ownership constraints

- Do not create a plaintext credential store or expose credentials to renderer, simulation, navigation, logs, or global nonsecret state.
- Keep real credential writes disabled until a native build verifies SQLCipher and protected key access, as described in [SECURITY_DESIGN.md](SECURITY_DESIGN.md) and [ADR 0001](adr/0001-fail-closed-vault-feasibility.md).
- Do not infer an SSO relationship from two accounts sharing an email identity. An account relationship must represent an explicit authentication dependency.
- Preserve stable semantic asset identifiers when asset packs change. The account-to-resident association and the saved Appearance model need explicit migration behavior before persistence is designed.

## Decisions still required before implementation

The physical schema and crypto envelope depend on the verified vault implementation. The project still needs to select and verify key derivation, key wrapping, biometric key access, encrypted media handling, and database open/fail-closed behavior. Once decided, record the schema version, entity relations, secret boundaries, migration ordering, and rollback/recovery behavior in the implementation and tests. This document should then be updated from actual migrations rather than treated as a schema specification.
