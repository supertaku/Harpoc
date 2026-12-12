# P2-M3/M4 — Asset preparation pipeline and LimeZu provider

Status: ready-for-human

## Scope

After issue 0002 identifies the source packs and licensed subset, add deterministic discovery/preparation/validation and a LimeZu provider using the existing manifest registry and static Metro texture references.

## Expected behavior

- Process only selected assets into `/assets/generated/premium/`; never mutate `Harpoc Assets/`.
- Preserve transparency, exact pixel sampling, stable semantic IDs, dimensions, frame metadata, and reproducible source hashes.
- Provide explicit premium and placeholder modes. Premium mode fails clearly when generated required assets are missing; placeholder mode bundles without them.
- Retain existing provider/renderer contracts unless evidence requires a minimal backwards-compatible extension.
- Keep the source archive, unused sizes, executable, and local previews out of build bundles.

## Dependencies

Issue 0002 inventory/license and an agreed semantic catalog. No runtime dependency should be added for processing.

## Validation

Focused deterministic pipeline tests, existing asset-manifest tests, `npm run validate:assets`, typecheck, and a Metro/Expo export for both local premium and placeholder configurations where tool constraints allow.

## Implementation outcome

The local selection now contains 93 definitions and 92 unique source PNGs. Deterministic preparation, source/output hashing, PNG cropping, static Metro mapping, auto/placeholder/premium modes, premium validation, and both Android JavaScript exports passed. Native builds and public license clearance remain outside this issue's completed implementation.
