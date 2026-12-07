# Git Publication

How approved work reaches the default branch: branches, the merged baseline, and what binds a review and CI to the head that merges.

## 1. Branches and the merged baseline

An approved document counts for a later phase only once it is **merged** into the default branch. Otherwise two sessions, worktrees or people can build on approvals the other cannot see, or that are never merged.

| Work | Branch | Merged before |
|---|---|---|
| Product and architect documents | `docs/foundation` (or one per phase) | `scaffold runtime` |
| Scaffold | `chore/scaffold` | the first `spec` |
| A feature's spec set, design and `tickets.md` | `docs/FEAT-NNN-<slug>` | `build prepare` of that feature or any of its tickets |
| A slice or ticket: build, review, fixes, its State changes | `<type>/<ITEM-ID>-<slug>` | dependents of the ticket (`DONE` reaches main with it) |
| Feature acceptance | `docs/accept-FEAT-NNN` | the feature counts as accepted |

CI ties branches to evidence: an item branch must carry the item's bound *ready for PR* review record; a `docs/…` branch needs none but may change nothing outside `docs/` (and the features root), so code cannot ride on it.

Entry checks that depend on merged work run `node <sdlc-kit>/plugins/sdlc/scripts/check-baseline.mjs` with the stage's flag: `--blueprint` for `scaffold runtime`, no flag for `spec behavior`, `--item <ID>` for `build prepare`. It refreshes the default branch from the remote and runs the validators on that commit's documents.

- Exit 0: the step may start; report the baseline SHA in the gate as the base.
- Exit 1: an entry condition is unmet on the baseline; the step stops and `Next` names what must merge first.
- Exit 3 (**blocked**): no remote, the fetch failed or the ref is unknown. The step reports *blocked*; it never falls back to local files. The owner may name another ref (`--ref`) or resolve the remote.
- A warning that a local copy differs from the merged one means the build follows the merged version; a needed change is an amendment at its owning step ([Workflow Control §7](workflow-control.md#7-amending-an-approved-artifact)).
