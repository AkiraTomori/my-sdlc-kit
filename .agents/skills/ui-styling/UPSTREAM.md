# Upstream

Imported skill. Do not edit; update by re-importing a newer pinned revision.

| Field | Value |
|---|---|
| Source | https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/2de1134dc4d1cfe112934611ae5803ae17a1bd7e/.claude/skills/ui-styling |
| Revision | `2de1134dc4d1cfe112934611ae5803ae17a1bd7e` |
| License | Apache-2.0 per the bundled [LICENSE.txt](LICENSE.txt) (the `SKILL.md` front matter says MIT; the licence file shipped with the skill is kept as is) |

## Local changes

- Not imported: `canvas-fonts/` (about 5.6 MB of font files under their own OFL licences), `scripts/tests/`, `scripts/.coverage`. `references/canvas-design-system.md` still mentions `./canvas-fonts`; canvas/poster work is outside this kit's use of the skill.

## How this kit uses it

Only when the project's approved `tech-stack.md` uses **Tailwind CSS** and/or **shadcn/ui**: for implementing tokens, responsive layout, theming and accessible components the way those libraries expect. Its scripts (`shadcn_add.py` runs `npx shadcn@<version> add`; `tailwind_config_gen.py` writes config) change the project and install packages, so they run only inside an approved implementation slice, never during design.
