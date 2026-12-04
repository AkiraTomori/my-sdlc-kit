# Upstream

Imported skill. Do not edit except for the local changes listed below; update by re-importing a newer pinned revision.

| Field | Value |
|---|---|
| Source | https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/2de1134dc4d1cfe112934611ae5803ae17a1bd7e/.claude/skills/ui-ux-pro-max |
| Revision | `2de1134dc4d1cfe112934611ae5803ae17a1bd7e` |
| License | MIT, Copyright (c) 2024 Next Level Builder ([LICENSE](LICENSE), copied from the repository root) |

## Local changes

- Script paths in `SKILL.md`: `${CLAUDE_PLUGIN_ROOT}/.claude/skills/ui-ux-pro-max/` → `${CLAUDE_PLUGIN_ROOT}/skills/ui-ux-pro-max/`, to match this plugin's layout.
- Not imported: `scripts/tests/` (upstream test suite).

## How this kit uses it

As a **research source**, never as an authority: search results are candidates that the `architect ui`, `spec ui` and `frontend-ui-design` work checks against the PRD, the project's `docs/ui/README.md` and `tokens.css`. Do not persist a second design system from its output (`--persist` writes files; use it only when the owner asks).
