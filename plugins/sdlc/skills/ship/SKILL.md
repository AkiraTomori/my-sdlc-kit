---
name: ship
description: Ship a reviewed slice, ticket or feature in gated steps (pr, merge, accept, release), opening the pull request, merging one exact authorized head, checking feature acceptance across merged work into an acceptance record, and exposing an accepted feature only to an authorized target and revision, by running the pr and verify skills with entry checks; use only when the owner invokes a ship step.
argument-hint: "<TICKET-ID|branch> <pr|merge> or <FEAT-ID> <accept|release>"
disable-model-invocation: true
---

# Ship

**Invocation:** $ARGUMENTS

Take a reviewed change into a pull request, merge it when the owner authorizes that exact head, and confirm a feature is complete once its work is merged. This skill is a **router** over [pr](../pr/SKILL.md) and [verify](../verify/SKILL.md), which can also be called on their own. Review is its own phase before this one: `/sdlc:review <ID> assess`.

Shared rules: [Workflow Control](../../references/workflow-control.md), [Lanes and Stages](../../references/lanes-and-stages.md) (stages 9–10, finding classes), [Git Publication](../../references/git-publication.md), [Work Items and Evidence](../../references/work-items-and-evidence.md).

## Steps

| Invocation | Runs | Produces | Requires | Gate |
|---|---|---|---|---|
| `/sdlc:ship <ID> pr` | [pr](../pr/SKILL.md) | an open PR (never merged) with evidence, findings by class, reviewed SHA, deferred items, a link to the review record | lane B: the item's latest review record says *ready for PR* and is bound to HEAD (only evidence records committed since; otherwise a delta review or a waiver record); lane A: a review in the response at the current HEAD, and a PR body with `Lane: A — <reason>`, every trigger answered *no*, and (for code) `Reviewed:` / `Verdict:` lines (`check-lane.mjs`); the owner asked for the PR | **owner** merges after green CI |
| `/sdlc:ship <ID> merge` | [Git Publication §5](../../references/git-publication.md#5-merge-the-approved-head) | the PR merged at the authorized head; the merge read back | the owner authorized merging **this PR at this SHA**; head unchanged, review bound, required checks green on that head | the authorization itself |
| `/sdlc:ship <FEAT> release` | [Git Publication §8](../../references/git-publication.md#8-release-authorize-exposure-separately) | the feature exposed on the authorized target at the authorized revision, observed there | Approved `acceptance.md` merged; the owner authorized **this target and this revision** | the authorization itself |
| `/sdlc:ship <FEAT> accept` | [verify](../verify/SKILL.md) on the integrated main branch + [spec-compliance](../code-review/references/spec-compliance.md) over the whole feature | `acceptance.md` ([template](assets/acceptance-template.md)): every AC in `spec.md` → merged PR, code, passing test, at a recorded main SHA; its PR | every ticket in `tickets.md` on the default branch is `DONE` or `CANCELLED`, no repair is open, and required post-merge checks passed on main | **owner** accepts the feature; then merges the acceptance PR |

`<ID>` is a ticket ID or, for lane A, a branch name (`accept` and `release` take a feature ID). The owner may always merge by hand instead of `merge`.

## Step rules

### pr

- Read the item's review records and confirm the binding before pushing: `node <plugin>/scripts/check-artifacts.mjs --base <base> --head HEAD --branch <branch> .` Every finding is a warning. Code changed after the reviewed SHA is worth a delta review (`/sdlc:review <ID> assess` again) or a waiver record; changes outside the code folders, documents included, need neither. Put the warnings in the PR body and go on; they need no extra commit ([Git Publication §2](../../references/git-publication.md#2-commits-and-pull-requests)).
- The branch name contains the item ID (`<type>/<ITEM-ID>-<slug>`, e.g. `feat/FEAT-003-T02-reset-link`): that is how the check knows which review must be bound.
- For a ticket, set its State to `DONE` in a commit that changes only that cell, before opening the PR. The default branch shows `DONE` only once the PR is merged; a closed PR never makes it true. The review binding allows this commit.
- Pushing the slice branch and opening the PR need the owner's request. The guard asks before protected pushes.
- Commits end with `[<ITEM-ID>]` and the PR title is `<ITEM-ID>: <title>` ([Git Publication §2](../../references/git-publication.md#2-commits-and-pull-requests)). Before pushing, compare what will be pushed with the approved candidate ([§3](../../references/git-publication.md#3-publish-the-approved-candidate)) and read the remote back.
- The PR body states what ran (with SHA), what did not run, findings by class and the reviewed SHA. Failing, pending or stale CI is never called green; checks on an earlier head do not count ([§4](../../references/git-publication.md#4-bind-review-and-ci-to-the-head)). Merging is the owner's, or `/sdlc:ship <ID> merge` with the owner's authorization for that exact head.

### merge

- Run only after the owner names the PR and the head SHA to merge, in words. Approving a document, a verdict or a PR is not that.
- Refresh and check before merging: `gh pr view <PR> --json headRefOid,isDraft,statusCheckRollup` shows the authorized SHA, not a draft, every required check passed on that SHA; `check-artifacts.mjs --base <base> --head <SHA> --branch <branch> .` passes. Any difference stops the step and goes back to the owner.
- Merge with `gh pr merge <PR> --merge --match-head-commit <SHA>` (the project's merge method from *Project settings*). Never `--auto`, never `--admin`; the guard denies both and any merge without a full `--match-head-commit`.
- Read back the merge and report it. With a merge queue, report *pending merge* until the queue merges it.
- With the github tracker, once the post-merge checks pass, close the ticket's issue as completed with `status:done` and run `check-tracker.mjs` ([GitHub tracker](../../references/trackers/github.md)); the PR body only says `Refs #N`.
- Then read the required post-merge checks on the merge commit. Report merged, pending and verified separately. A failure is not delivery: follow [Git Publication §7](../../references/git-publication.md#7-verify-delivery-repair-a-failed-post-merge-check) (a repair ticket; the repaired ticket back to `IN-REVIEW`).

### accept

- Work from the refreshed main branch and record its SHA. For every AC in `spec.md`: the merged change that implements it and the passing test that proves it. Run the feature's acceptance and integration checks named in `test-strategy.md` and `design.md`; mock-backed checks do not prove real integration. Every scenario tagged `@acceptance` in `spec.md` is run end to end through the real entry point and listed in `acceptance.md` §2 under *ACs*. Every `@ui` AC is seen rendered on that SHA with [browser-check](../browser-check/SKILL.md) and listed in §4.
- Write `acceptance.md` from the [template](assets/acceptance-template.md) in **Draft** on the branch `docs/accept-FEAT-NNN`, run `check-evidence.mjs`, and present it at the gate. A gap is a new slice or ticket (back to `/sdlc:plan`), not a silent fix, and keeps the record in Draft.
- A gap the owner chooses to accept anyway needs the owner's `OVERRIDE <FEAT> accept-incomplete: <reason>`, recorded as the `Override:` header line naming exactly the gaps ([Work Items and Evidence §3](../../references/work-items-and-evidence.md#3-overrides-waivers-and-cancellation)).
- After the owner accepts, set `Status: Approved <date> (<owner>)`, commit with the subject `docs(accept): record acceptance [FEAT-NNN]`, run `check-artifacts.mjs --base origin/<default> --head HEAD --branch docs/accept-FEAT-NNN .` before pushing, and open the acceptance PR when the owner asks. As a `docs/` branch it needs no review record, and the check rejects it if it changes anything outside `docs/`. The feature counts as accepted only once that PR is merged. The record is never edited afterwards.

### release

- Entry: the feature's Approved `acceptance.md` is on the default branch; design §13 names the exposure mechanism. The owner names the target and the revision or artifact in words; approving acceptance or a merge is not that.
- Expose with the project's release mechanism, for that target and revision only; the guard asks before deploy commands. Then observe the target with the checks that apply there.
- Report acceptance, merge, verified completion and exposure separately. A failure on the target is rolled back only with the owner's authorization and becomes a repair ticket. Nothing is written into project documents; the release lives in the PR, deployment record or tracker.

**Handoff:** end with the exit report ([Workflow Control §6](../../references/workflow-control.md#6-exit-report)); `Next` names exactly one command and is not run. After `accept`, `Next` is `/sdlc:ship <FEAT> release` when the owner wants it exposed now, else `/sdlc:spec <next FEAT in catalog order> behavior`.
