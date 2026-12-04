---
name: ship
description: Ship a reviewed slice, ticket or feature in gated steps (pr, accept), opening the pull request without merging and checking feature acceptance across merged work, by running the pr and verify skills with entry checks; use only when the owner invokes a ship step.
argument-hint: "<FEAT-ID|TICKET-ID|branch> <pr|accept>"
disable-model-invocation: true
---

# Ship

**Invocation:** $ARGUMENTS

Take a reviewed change into a pull request, and confirm a feature is complete once its work is merged. This skill is a **router** over [pr](../pr/SKILL.md) and [verify](../verify/SKILL.md), which can also be called on their own. Review is its own phase before this one: `/sdlc:review <ID> assess`.

Shared rules: [Workflow Control](../../references/workflow-control.md), the project's `AGENTS.md` (§5.2 stages 9–10, §5.3 finding classes).

## Steps

| Invocation | Runs | Produces | Requires | Gate |
|---|---|---|---|---|
| `/sdlc:ship <ID> pr` | [pr](../pr/SKILL.md) | an open PR (never merged) with evidence, findings by class, reviewed SHA, deferred items | `/sdlc:review <ID> assess` verdict *ready for PR* at the current HEAD (or a delta review / owner waiver for later commits); the owner asked for the PR | **owner** merges after green CI |
| `/sdlc:ship <FEAT> accept` | [verify](../verify/SKILL.md) on the integrated main branch + [spec-compliance](../code-review/references/spec-compliance.md) over the whole feature | acceptance report: every AC in `spec.md` → merged PR, code, passing test | every ticket / slice of the feature merged | **owner** accepts the feature |

`<ID>` is a feature ID, a ticket ID or, for lane A, a branch name (`accept` takes a feature ID only).

## Step rules

### pr

- Commits after the reviewed SHA need a delta review (`/sdlc:review <ID> assess` again) or an owner waiver stated in the PR.
- Pushing the slice branch and opening the PR need the owner's request (`AGENTS.md` permissions). The guard asks before protected pushes.
- The PR body states what ran (with SHA), what did not run, findings by class and the reviewed SHA. Failing CI is never called green; merge stays with the owner.

### accept

- Read-only on the merged main branch. For every AC in `spec.md`: the merged change that implements it and the passing test that proves it. Run the feature's acceptance and integration checks named in `test-strategy.md` and `design.md`; mock-backed checks do not prove real integration.
- A gap is a new slice or ticket (back to `/sdlc:plan`), not a silent fix. No document records the acceptance; it goes in the response and the tracker if the owner uses one.

**Handoff:** end with the exit report ([Workflow Control §6](../../references/workflow-control.md#6-exit-report)); `Next` names exactly one command and is not run. After `accept`, `Next` is `/sdlc:spec <next FEAT in catalog order> behavior`.
