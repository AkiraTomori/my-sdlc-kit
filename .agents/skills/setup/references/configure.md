# Step: configure

**Produces:** `sdlc.config.json`, `AGENTS.md`, `CLAUDE.md`, `.claude/settings.json`, the PR template, the *SDLC Artifacts Gate* workflow (a report that never fails), `docs/conventions/test-strategy.md`, ignore rules; on the branch `chore/setup`.

## 1. Entry check

- [ ] The project is a git repository with a first commit on its default branch, and unrelated changes in the worktree are left alone.
- [ ] The `sdlc@sdlc-kit` plugin is installed (`claude plugin list`). The kit is not added to the project: no submodule, no copy.
- [ ] `sdlc.config.json` does not exist on the default branch. If it does, this is an **amendment**: change only what the owner named, then go to §4.

## 2. Read set

`README.md`, manifests and lockfiles, the folder layout, existing `AGENTS.md`, `CLAUDE.md`, `.claude/settings.json`, `.github/`, `.gitignore`; for GitHub, `gh repo view`.

## 3. Procedure

1. Create `chore/setup` from the refreshed default branch (or reuse it).
2. Preview, then copy: `node <plugin>/scripts/init-project.mjs --dry-run .`, then without `--dry-run`. It copies the templates that ship with the plugin, fills in the default branch, and never overwrites. Merge every file it reports as `KEPT` by hand.
3. Fill `sdlc.config.json` ([schema](../../../schemas/sdlc.config.schema.json)):

   | Setting | How to decide |
   |---|---|
   | `owner`, `languages` | ask |
   | `mergeMethod` | what the repository allows; recommend `merge`, which keeps reviewed SHAs on the default branch |
   | `tracker` | `local`, or `github` with `repo` when the team follows work in issues |
   | `codeFolders` | folders holding product code; `[]` treats every non-Markdown file outside `docs/` as code |
   | `laneBPaths` | schema, contract and shared-kernel folders the built-in list does not know |
   | `securityPaths` | where this project decides access, handles secrets, money or personal data, or parses untrusted input. Name real folders; an empty list needs the owner's word that the built-in one is enough |
   | `uiPaths` | leave out for a web UI in the usual file types; list globs for another UI technology; `[]` when there is no UI |

4. Fill `AGENTS.md`: what the project is, the remaining settings, invariants. Delete rows and links that do not apply yet. A value held in `sdlc.config.json` is not repeated.
5. Run `node <plugin>/scripts/check-setup.mjs .` and fix what it reports that the owner wants fixed now; the rest goes in the gate as open warnings.

## 4. Gate

Present the files (created, merged, kept), each decision with its reason, the script's output, and the writes that follow: commit, push `chore/setup`, open the PR. After approval do exactly those. The owner merges.

**Next:** `/sdlc:setup verify`.
