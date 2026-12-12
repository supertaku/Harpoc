# M9-A — Search fictional Residents by display-safe labels

Status: ready-for-human

## Scope

This is a prototype-only subset of Master Plan M9. Search only the three existing fictional, in-memory Residents by their display-safe `serviceName` and `accountLabel`. It does not implement vault search, account retrieval, credential access, search indexing tied to unlock, or the full M9 milestone.

## Expected behavior

- Provide a pure local search function that accepts a narrow Resident projection containing only `id`, `serviceName`, and `accountLabel`.
- Match case-insensitively across the service and account labels and rank useful exact, prefix/substring, and common single-typo matches ahead of weaker results.
- Return stable results containing only the existing Resident ID and those two display labels. Preserve stable input order for equal-ranked results.
- Return no matches for an empty or whitespace-only query.
- Do not search, index, log, or return account IDs, usernames, email addresses, family IDs, credentials, or any other metadata.
- Use no network, persistent index, new dependency, or vault code.

## Files

- `src/features/resident-search/searchResidents.ts` — new pure search module with a narrow input/output type.
- `tests/features/resident-search/searchResidents.test.ts` — focused public-interface tests; test-engineer owned.

Do not edit `app/index.tsx`; issue 0019 owns the UI integration.

## Dependencies

- Existing fictional `DEMO_RESIDENTS` in `app/index.tsx` and `ResidentId` in `src/contracts/world.ts`.
- No dependency on vault, account CRUD, credential, family, or persistence milestones.

## Validation

- Verify case-insensitive exact and partial matches.
- Verify a common misspelling ranks the intended Resident ahead of unrelated results.
- Verify `accountLabel` distinguishes fictional Residents that share a service name.
- Verify stable ordering for equal scores and no results for blank input.
- Include an input with an excluded account/family field whose value exactly matches the query and verify that field never produces a match.
- Run the focused test, TypeScript check, and the repository verification requested by the test-engineer phase.

## Limitations

This search is limited to fictional in-memory display labels. It is not an authorized account-metadata index and must not be described as completing M9.

## Verification evidence

- `npm test -- --runInBand tests/features/resident-search/searchResidents.test.ts tests/simulation/summonPosition.test.ts` — 2 suites passed, 12 tests passed.
- `npm run typecheck` — passed.

## Tech-lead review

- No findings. `searchResidents` normalizes case and whitespace, ranks exact labels before prefixes, substrings, and one-edit matches (including adjacent transpositions), and uses original input index to keep equal-ranked results stable. Blank queries return no results.
- The search interface reads only `id`, `serviceName`, and `accountLabel`; result construction explicitly returns only those three fields. The regression input with account, family, username, email, and credential metadata confirms those values neither match nor appear in results.
- The one-pass typo comparison is linear in the compared label/query lengths; sorting the matching Residents is `O(n log n)`. This is appropriate for the three-resident fictional in-memory scope and introduces no dependency or persistent index.
- The recorded focused run passed 2 suites / 12 tests across issues 0017 and 0018, and `npm run typecheck` passed. Review was source-level; no additional checks were run. This prototype-only search does not index account metadata or complete M9.
- Canonical status remains `ready-for-human`.
