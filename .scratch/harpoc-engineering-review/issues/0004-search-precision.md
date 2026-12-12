# 0004 — Correct fixture search false positives

Status: ready-for-human

## Scope

Correct broad one-character/fuzzy search matches (for example `z` matching nearly all residents) while retaining intended prefix/substring matches and typo ordering.

## Acceptance

- Query `z` no longer matches unrelated fixture residents and query `1` no longer matches every account-number label.
- Exact, prefix, and useful substring matches remain.
- One-edit typo matches remain last in result ordering.

## Validation

Add focused normal/dense fixture regression tests and retain existing exact/prefix/substring/fuzzy tests.

## Implementation evidence

- Search keeps exact, prefix and substring ranking for every query. Fuzzy matching skips tokens shorter than two characters and numeric-only tokens, while retaining useful one-edit typo matches.
- In the normal fixture, `z` returns no residents and `1` returns the ten literal suffix matches. In the dense fixture, `z` returns none and `1` returns the 40 labels containing 1 in suffixes 1, 10, 11 and 12.
- The `z`, `1`, numeric ordinal (`100` versus `101`), and mixed short numeric-token regressions failed before the change; focused search tests passed 9/9 after the change, including existing typo-order coverage.
