# Build deterministic UI evaluation fixtures

Status: ready-for-human

P3-M1 requires repeatable synthetic scenarios for the isolated evaluation profile. The current demo has three fixed fictional residents only, which cannot evaluate normal/dense community composition, accessibility of lists or search at representative sizes.

## Scope

- Provide empty, small (8–12), normal (30–50) and dense (100–200) evaluation scenarios.
- Use fictional, display-safe service/account labels, stable IDs, a fixed random seed, consistent map/camera settings and repeatable family/appearance samples where the existing UI supports them.
- Keep Credential values, vault keys and real account data out of fixtures and renderer props. Do not add an authentication bypass, persistence or navigation-based fixture selection.
- Make fixtures selectable only in the isolated evaluation build. Production builds must not expose fixture controls or scenario data as a user feature.
- Keep purchased art private; fixtures may reference the already prepared local Premium provider only.
- Record which planned scenarios cannot be represented because account types, auth methods, families, SSO, images/GIFs or credential flows do not exist.

## Acceptance evidence

- Each scenario creates the requested deterministic number of fictional residents, or an explicit empty state.
- IDs, labels, appearances and initial world positions remain stable across repeated builds.
- The empty and dense scenarios launch on the physical evaluation build without crashing; search can query the dense fixture.
- Device screenshots capture the same map and camera for small, normal and dense scenes.
- Fixture access is confirmed absent from the production app configuration and user-facing production navigation.

## Current evidence

`src/features/evaluation/evaluationFixtures.ts` defines deterministic counts of 0, 10, 36 and 120. The isolated evaluation profile selects the fixture; production config rejects the selector and exposes no fixture metadata. IDs, uniquely disambiguated repeated service/account labels, family groups and 16 appearance variants are stable. Earlier fixture/config checks passed 10/10; after the R1 account-label and spawn changes, focused fixture/simulation checks pass 14/14 and TypeScript passes. All four fixture builds were previously installed and captured. Dense search reaches selectable repeated-service results. **P3-M1 remains partial:** the model has no authentication-method or SSO dependency fields, custom-image/GIF cases, or credential flows. Those planned scenario categories are not represented.
