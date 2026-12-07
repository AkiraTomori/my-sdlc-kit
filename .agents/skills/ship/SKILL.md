---
name: ship
description: Ship a reviewed slice, ticket or feature in gated steps (pr, accept), opening the pull request without merging and checking feature acceptance across merged work into an acceptance record, by running the pr and verify skills with entry checks; use only when the owner invokes a ship step.
argument-hint: "<FEAT-ID|TICKET-ID|branch> <pr|accept>"
disable-model-invocation: true
---

# Ship

**Invocation:** $ARGUMENTS

Take a reviewed change into a pull request, and confirm a feature is complete once its work is merged. This skill is a **router** over [pr](../pr/SKILL.md) and [verify](../verify/SKILL.md), which can also be called on their own. Review is its own phase before this one: `/sdlc:review <ID> assess`.

Shared rules: [Workflow Control](../../references/workflow-control.md), [Lanes and Stages](../../references/lanes-and-stages.md) (stages 9–10, finding classes), [Git Publication](../../references/git-publication.md), [Work Items and Evidence](../../references/work-items-and-evidence.md).

## Steps

| Invocation | Runs | Produces | Requires | Gate |
|---|---|---|---|---|
| `/sdlc:ship <ID> pr` | [pr](../pr/SKILL.md) | an open PR (never merged) with evidence, findings by class, reviewed SHA, deferred items, a link to the review record | lane B: the item's latest review record says *ready for PR* and is bound to HEAD (only evidence records committed since; otherwise a delta review or a waiver record); lane A: a review in the response at the current HEAD; the owner asked for the PR | **owner** merges after green CI |
| `/sdlc:ship <FEAT> accept` | [verify](../verify/SKILL.md) on the integrated main branch + [spec-compliance](../code-review/references/spec-compliance.md) over the whole feature | `acceptance.md` ([template](assets/acceptance-template.md)): every AC in `spec.md` → merged PR, code, passing test, at a recorded main SHA; its PR | every ticket in `tickets.md` on the default branch is `DONE` or `CANCELLED` (single slice: its PR merged) | **owner** accepts the feature; then merges the acceptance PR |

`<ID>` is a feature ID, a ticket ID or, for lane A, a branch name (`accept` takes a feature ID only).

## Step rules

### pr

- Read the item's review records and confirm the binding before pushing: `node <sdlc-kit>/plugins/sdlc/scripts/check-artifacts.mjs --base <base> --head HEAD --branch <branch> .` Commits after the reviewed SHA need a delta review (`/sdlc:review <ID> assess` again) or a waiver record; CI repeats this check on the PR.
- The branch name contains the item ID (`<type>/<ITEM-ID>-<slug>`, e.g. `feat/FEAT-003-T02-reset-link`): that is how CI knows which review must be bound.
- For a ticket, set its State to `DONE` in a commit that changes only that cell, before opening the PR. The default branch shows `DONE` only once the PR is merged; a closed PR never makes it true. The review binding allows this commit.
- Pushing the slice branch and opening the PR need the owner's request. The guard asks before protected pushes.
- The PR body states what ran (with SHA), what did not run, findings by class and the reviewed SHA. Failing CI is never called green; merge stays with the owner.

### accept

- Work from the refreshed main branch and record its SHA. For every AC in `spec.md`: the merged change that implements it and the passing test that proves it. Run the feature's acceptance and integration checks named in `test-strategy.md` and `design.md`; mock-backed checks do not prove real integration.
- Write `acceptance.md` from the [template](assets/acceptance-template.md) in **Draft** on the branch `docs/accept-FEAT-NNN`, run `check-evidence.mjs`, and present it at the gate. A gap is a new slice or ticket (back to `/sdlc:plan`), not a silent fix, and keeps the record in Draft.
- After the owner accepts, set `Status: Approved <date> (<owner>)`, commit, and open the acceptance PR when the owner asks. As a `docs/` branch it needs no review record, and CI rejects it if it changes anything outside `docs/`. The feature counts as accepted only once that PR is merged. The record is never edited afterwards.

**Handoff:** end with the exit report ([Workflow Control §6](../../references/workflow-control.md#6-exit-report)); `Next` names exactly one command and is not run. After `accept`, `Next` is `/sdlc:spec <next FEAT in catalog order> behavior`.
