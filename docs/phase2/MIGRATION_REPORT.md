# Phase 2 migration assessment

Status: migration assessment complete; migration code is not applicable to the current prototype.

## Baseline

Phase 1 stores fictional Resident positions and confirmed Appearance choices in app memory only. No account database, vault, credential repository, persisted appearance, family-home assignment, imported user media, or persistent world-state store exists. The current workspace contains no legacy user data or schema that can be migrated.

The premium integration keeps Appearance values semantic and provider-independent. Selection filenames, source file paths, crop rectangles, and source hashes remain in build-time asset metadata and are not written into `Appearance`. Switching providers does not add persistent storage or create a migration target.

## Migration decision

No migration was authored. Inventing a schema migration for visual asset work would not preserve any existing data and would imply persistence that the prototype does not have. Resident IDs, initial positions, Appearance selections, scene identifiers, and search/summon requests remain fictional, in-memory state.

When persistence is designed in a future vault phase, it will need an explicit schema/version contract and tests for stable Resident IDs, semantic appearance IDs, deterministic fallback when a referenced asset is missing, and recoverable updates. That work depends on the M6 native encrypted-storage and protected-key gate; this report does not pre-emptively design or claim that migration.

## Evidence and limits

- Source inspection found no repository/schema/migration path for credentials or Appearance persistence.
- The supplied Phase 2 requirements prohibit inventing a vault or schema migration for this visual asset work.
- Native encrypted storage, protected key access, and user-data migration remain unverified and unimplemented.

See [Phase 2 implementation status](IMPLEMENTATION_STATUS.md) and [known limitations](../KNOWN_LIMITATIONS.md).
