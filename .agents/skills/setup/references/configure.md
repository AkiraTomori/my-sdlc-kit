# Step: configure

**Produces:** `sdlc.config.json`, `AGENTS.md`, `CLAUDE.md`, `.claude/settings.json`, the PR template, the *SDLC Artifacts Gate* workflow, `docs/conventions/test-strategy.md`, ignore rules; on the branch `chore/setup`.

## 1. Entry check

- [ ] The project is a git repository with a first commit on its default branch, and unrelated changes in the worktree are left alone.
- [ ] sdlc-kit is a submodule inside the project (`git submodule status`).
- [ ] `sdlc.config.json` does not exist on the default branch. If it does, this is an **amendment**: change only what the owner named, then go to §4.

## 2. Read set

`README.md`, manifests and lockfiles, the folder layout, existing `AGENTS.md`, `CLAUDE.md`, `.claude/settings.json`, `.github/`, `.gitignore`; for GitHub, `gh repo view`.

## 3. Procedure

1. Create `chore/setup` from the refreshed default branch (or reuse it).
2. Preview, then copy: `node <sdlc-kit>/plugins/sdlc/scripts/init-project.mjs --dry-run .`, then without `--dry-run`. It fills in the submodule path and the default branch, and never overwrites. Merge every file it reports as `KEPT` by hand.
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
5. Run `node <sdlc-kit>/plugins/sdlc/scripts/check-setup.mjs .` until it reports no error.

## 4. Gate

Present the files (created, merged, kept), each decision with its reason, the script's output, and the writes that follow: commit, push `chore/setup`, open the PR. After approval do exactly those, and report the first run of the *SDLC Artifacts Gate*. The owner merges.

**Next:** `/sdlc:setup verify`.
