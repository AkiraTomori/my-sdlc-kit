# Git Publication

How approved work reaches the default branch: branches, the merged baseline, and what binds a review and CI to the head that merges.

## 1. Branches and the merged baseline

An approved document counts for a later phase only once it is **merged** into the default branch. Otherwise two sessions, worktrees or people can build on approvals the other cannot see, or that are never merged.

| Work | Branch | Merged before |
|---|---|---|
| Setup (config, instructions; nothing else) | `chore/setup` | `docs/product` |
| Product documents (proposal, PRD, catalog) | `docs/product` | `architect domain` |
| Architecture documents (blueprint, ADRs, conventions, test strategy) | `docs/architecture` | `scaffold runtime` |
| Code patterns (`docs/conventions/patterns.md`, optional) | `docs/patterns` | nothing waits for it |
| Scaffold | `chore/scaffold` | the first `spec` |
| A feature's spec set, design and `tickets.md` | `docs/FEAT-NNN-<slug>` | `build prepare` of that feature or any of its tickets |
| A ticket: build, review, fixes, its State changes | `<type>/<TICKET-ID>-<slug>` | dependents of the ticket (`DONE` reaches main with it) |
| Feature acceptance | `docs/accept-FEAT-NNN` | the feature counts as accepted |

CI builds, tests and scans the software. About this process it only reports (*SDLC Artifacts Gate*, warnings that never fail): `/sdlc:ship <ID> pr` checks it, locally, before the PR is opened (`check-artifacts.mjs`). There, an item branch must carry the item's bound *ready for PR* review record; a `docs/…` branch needs none but may change nothing outside `docs/` (and the features root), so code cannot ride on it; any other branch is lane A and may not change a lane B path, and its PR body declares the lane ([Lanes and Stages §1](lanes-and-stages.md#1-classify-pick-a-lane)).

Entry checks that depend on merged work run `node <plugin>/scripts/check-baseline.mjs` with the stage's flag: `--product` for `architect domain`, `--blueprint` for `scaffold runtime`, no flag for `spec behavior`, `--item <ID>` for `build prepare`. It refreshes the default branch from the remote and runs the validators on that commit's documents.

- Exit 0: the step may start; report the baseline SHA in the gate as the base, and any warning.
- A mistake inside a merged document is a warning: go on, and fix it in the next PR that may touch it. Do not open a PR only for it.
- Merging the scaffold PR is the approval of `docs/environment.md`: the checks need the file on the baseline, not its status line.
- A `WARN` that an entry condition is unmet on the baseline is reported at the gate with what should merge first; the step goes on unless the owner says otherwise.
- Exit 3: no remote, the fetch failed or the ref is unknown, so nothing was checked. The step says so; it never reports a pass from local files. The owner may name another ref (`--ref`) or resolve the remote.
- A warning that a local copy differs from the merged one is either an unintended edit (restore it) or an amendment made on the branch at hand, named at the gate ([Workflow Control §7](workflow-control.md#7-amending-an-approved-artifact)).

## 2. Commits and pull requests

| Purpose | Format | Example |
|---|---|---|
| Commit on an item branch (build, review record, State changes) | `<type>(<scope>): <summary> [<ITEM-ID>]` | `feat(reset): refuse a used link [FEAT-003-T02]` |
| Commit on a feature's docs branch | `docs(<step>): <summary> [FEAT-NNN]` | `docs(spec): add reset behavior [FEAT-003]` |
| Commit on `docs/accept-FEAT-NNN` | `docs(accept): <summary> [FEAT-NNN]` | `docs(accept): record acceptance [FEAT-003]` |
| Foundation and scaffold commits | `docs(<step>): <summary>`, `chore(scaffold): <summary>` | `chore(scaffold): require the verify job` |
| PR title | `<ITEM-ID>: <title>` | `FEAT-003-T02: Refuse a used reset link` |

- The type follows the change (`feat`, `fix`, `test`, `refactor`, `docs`, `chore`); the scope is a module or area from the project's conventions. Use the body for the why when the summary cannot carry it.
- On any branch whose name contains an item ID (item branches, `docs/FEAT-NNN-<slug>`, `docs/accept-FEAT-NNN`), commits (merge commits excepted) end with `[<that ID>]`. Check before the **first** push of every such branch (`check-artifacts.mjs --base origin/<default> --head HEAD --branch <branch> .`). A wrong subject is only a warning: leave it, never rewrite published history or open another PR for it.
- **Validate, then commit once.** Run the validators on the working tree, fix everything they report together, and commit the result: one commit per approved step, not a commit followed by fix-up commits. When something is found after the commit: not pushed and not reviewed, amend that commit; otherwise report it and fold the fix into the next change to that document. A warning alone is never a reason for another commit, push or PR.
- The PR body follows the project's PR template, links the review record and the requirements it delivers, and lists what ran (with SHA), what did not, and deferred findings. Ticket references stay non-closing until the ticket is DONE on the default branch.

## 3. Publish the approved candidate

What the owner approved at a gate is a **candidate**: an exact commit (or tree) on an exact base. Publish that, not something near it.

1. Before the gate, check the whole intended diff (`git diff <base>...HEAD`), exclude secrets and unrelated changes, run the required local checks, and present the candidate SHA and its base.
2. After approval, before pushing, compare what will be pushed with the candidate: `git diff --name-only <candidate> HEAD` must be empty, or touch only what the approval itself named (the review record, a State change, a returned URL). Anything else is a new candidate and goes back through its gate.
3. Push and read the remote back: `git ls-remote origin <branch>` (or `gh pr view --json headRefOid`) must show the SHA you meant to publish. If a push or PR write may have half-succeeded, read the remote state before retrying; never repeat a confirmed write.

## 4. Bind review and CI to the head

- A review counts only for the head it is bound to ([Work Items and Evidence §2](work-items-and-evidence.md#2-evidence-records)); `ship pr` and `ship merge` check it. Markdown changed after the review only warns; when it changes what was agreed, run a delta review.
- A check that passed on an earlier head proves nothing about the current one. Read the checks of the PR's current head: `gh pr view <PR> --json headRefOid,statusCheckRollup` and compare `headRefOid` with the approved SHA. A skipped, missing, cancelled, pending or stale required check is not green.
- When the repository uses a merge queue, the checks that count are the ones on the queue's merge group (the workflow listens to `merge_group`).

## 5. Merge the approved head

The owner merges, or authorizes the agent to merge **one exact PR at one exact head** (`/sdlc:ship <ID> merge`). An approval of a document, a review verdict or a request for a PR is not that authorization.

1. Refresh: the PR's head equals the authorized SHA, its review record is bound to that head, its required checks passed on that head, and it is not a draft.
2. Merge with the project's merge method (*Project settings*; a merge commit keeps reviewed SHAs on the default branch) and the head pinned:
   `gh pr merge <PR> --merge --match-head-commit <full SHA>`
3. Never `--auto` (it merges a head nobody approved) and never `--admin` (it bypasses protection). The plugin's guard denies `gh pr merge` without a 40-character `--match-head-commit`, and with `--auto` or `--admin`.
4. With a required merge queue, submit the same pinned head; it is *pending merge* until the queue merges it. Report it that way.
5. Read back the merge: the PR is merged and the default branch contains its merge commit.

## 6. Clean up branches

After the merge and the post-merge checks are confirmed, look at the local and remote topic branch separately. Keep a branch that is checked out in a worktree, has unpushed or divergent commits, or is needed by pending work, and say why. For each other branch, name it (and its remote) and ask the owner whether to delete it; a merge authorization is not a deletion authorization. Cleanup never blocks delivery.

## 7. Verify delivery; repair a failed post-merge check

A merge is delivered only when the default branch's required post-merge checks pass on the merge commit. Read them (`gh run list --branch <default> --commit <merge SHA>` or the commit's check runs) and report merged, checks pending and verified separately.

When a required post-merge check fails:

1. Do not claim delivery. Keep the failed run as evidence (check name, run link, merge SHA); do not rerun it until green and call that a pass.
2. Through the feature's docs branch (`docs/FEAT-NNN-<slug>`, a `/sdlc:plan <FEAT> tickets` addition), add a **repair ticket**: next ticket number, State `READY`, details with `- **Repairs:** <ITEM-ID> — <check> failed at <sha7> (<run link>)` and `- **Added:** <date> (<owner>): <reason>`. Set the repaired ticket's State back to `IN-REVIEW` in the same commit. A feature accepted before tickets were required (no `tickets.md`) is repaired by a ticket that `Repairs: FEAT-NNN`.
3. The repair goes through build, review and ship like any ticket. Its PR sets both the repair and the repaired ticket to `DONE` (State-only for the repaired one), so main shows them DONE together once it merges.
4. After the repair merges, verify the same required checks pass on the repaired default branch, and record both PRs and runs in the repair's PR. `check-status.mjs` fails while a ticket is `DONE` but its repair is open.
5. Before acceptance, acceptance waits for every ticket, repairs included. **After** acceptance (a failure found later, or on the release target, §8), an open repair and the ticket it reopened do not un-accept the feature: the gate stays green while the repair is open, and the repair must still reach `DONE` with its target. A failure that needs new behavior rather than a fix is a new feature, not a repair.

## 8. Release: authorize exposure separately

Merging is not releasing. A merged slice reaches the default branch behind the exposure boundary its design names (§13: a flag left off, a build not released, infrastructure not applied), so unfinished behavior never reaches real users or resources.

- If a merge would cross that boundary (the flag is missing, the default is on, a deploy runs on merge), fix it before merging.
- Exposure happens only in `/sdlc:ship <FEAT> release`, after the feature is accepted (its Approved `acceptance.md` merged), and only with the owner's authorization for **the exact target** (environment, tenant, percentage) **and the exact revision or artifact** (merge SHA, build ID, image digest). An authorization for one target or revision does not extend to another.
- Use the project's release mechanism from *Project settings*. The guard asks before deploy and publish commands; that prompt is a backstop, not the authorization.
- After exposing, observe the target (the feature's acceptance checks or health signals that apply there) and report acceptance, merge, verified completion and exposure as four separate facts. A failure on the target is rolled back through the same mechanism when the owner authorizes it, and becomes a repair ticket (§7).
- A deferred release follows the project's operational process; the feature stays accepted but not exposed.
