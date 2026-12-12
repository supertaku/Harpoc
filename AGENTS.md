## Agent skills

### Issue tracker

Track work in local Markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Use the default state labels `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, and `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Harpoc is a single domain context. Read `GLOSSARY.md` for domain terms and relevant decisions in `docs/adr/`. See `docs/agents/domain.md`.

## Harpoc rules

- Keep vault code and secrets out of the game-world engine, renderer, global UI state, navigation parameters, and logs.
- Keep real credential persistence disabled until a native development build verifies encrypted storage and protected key access. Use fictional in-memory data until then.
- Keep premium LimeZu files outside the repository and defer their integration until the user provides them.
- Treat the attached Master Implementation Plan as the scope source. Track implementation evidence in `docs/IMPLEMENTATION_STATUS.md`.
