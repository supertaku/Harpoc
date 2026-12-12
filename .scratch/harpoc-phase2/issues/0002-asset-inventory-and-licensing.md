# P2-M1/M2 — Asset inventory, licensing, and source protection

Status: ready-for-human

## Scope

Inspect the local Modern Exteriors and Modern Interiors source trees and supplied licenses; identify pack variants, categories, source layouts, and terms. Protect the purchase source and keep the Character Generator installer unopened and unexecuted.

## Expected behavior

Inventory evidence is based on actual source files and image metadata. Licensing notes distinguish project use from standalone asset distribution and record ambiguities for public catalog distribution. No purchased image is embedded in the documentation. The workspace lacks `.git` metadata, so tracked-file state cannot be verified.

## Dependencies

The source folder `Harpoc Assets/` exists. `/Harpoc Assets/` and `/assets/generated/premium/` have been added to `.gitignore`. Git/history checks remain unavailable because `.git` is absent.

## Validation

Check: [asset inventory](../../../docs/phase2/ASSET_INVENTORY.md), [license and attribution record](../../../docs/phase2/ASSET_LICENSES.md), root ignores, source hash evidence, and license PDF visual review. Product page terms were cross-checked. The version of the extracted source distributions remains unverified, and public distribution of a dynamic character catalog remains a license question.
