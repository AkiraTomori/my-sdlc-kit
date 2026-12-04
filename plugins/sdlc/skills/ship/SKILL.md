---
name: ship
description: Ship a built slice, ticket or feature in gated steps (review, pr, accept), running a spec-based review, opening the pull request without merging, and checking feature acceptance across merged work, by running the review, pr and verify skills with entry checks; use only when the owner invokes a ship step.
argument-hint: "<FEAT-ID|TICKET-ID|branch> <review|pr|accept>"
disable-model-invocation: true
---

# Ship

**Invocation:** $ARGUMENTS

Take a built change through review and into a pull request, and confirm a feature is complete once its work is merged. This skill is a **router** over [review](../review/SKILL.md), [pr](../pr/SKILL.md) and [verify](../verify/SKILL.md), which can also be called on their own (lane A uses `pr` directly).

Shared rules: [Workflow Control](../../references/workflow-control.md), the project's `AGENTS.md` (§5.2 stages 8–10, §5.3 finding classes).

## Steps

| Invocation | Runs | Produces | Requires | Gate |
|---|---|---|---|---|
| `/sdlc:ship <ID> review` | [review](../review/SKILL.md) (code review against the spec set, read-only) | requirement matrix, conformance tables, findings, **reviewed SHA**, verdict | `/sdlc:build <ID> check` passed at the current HEAD | none: Blockers → `/sdlc:build <ID> run`; otherwise next is pr |
| `/sdlc:ship <ID> pr` | [pr](../pr/SKILL.md) | an open PR (never merged) with evidence, findings by class, reviewed SHA, deferred items | review verdict *ready for PR*, or an owner waiver; the owner asked for the PR | **owner** merges after green CI |
| `/sdlc:ship <FEAT> accept` | [verify](../verify/SKILL.md) on the integrated main branch + [spec-compliance](../review/references/spec-compliance.md) over the whole feature | acceptance report: every AC in `spec.md` → merged PR, code, passing test | every ticket / slice of the feature merged | **owner** accepts the feature |

`<ID>` is a feature ID, a ticket ID or, for lane A, a branch name (`accept` takes a feature ID only).

## Step rules

### review

- Commits after the reviewed SHA need a **delta review** (`/sdlc:ship <ID> review` again on `<reviewed-sha>..HEAD`) or an owner waiver in the PR.
- Blockers go back to `/sdlc:build <ID> run`. A finding that changes behavior or scope goes back to `/sdlc:spec` or `/sdlc:plan` as an amendment, not into a quick fix.

### pr

- Pushing the slice branch and opening the PR need the owner's request (`AGENTS.md` permissions). The guard asks before protected pushes.
- The PR body states what ran (with SHA), what did not run, findings by class and the reviewed SHA. Failing CI is never called green; merge stays with the owner.

### accept

- Read-only on the merged main branch. For every AC in `spec.md`: the merged change that implements it and the passing test that proves it. Run the feature's acceptance and integration checks named in `test-strategy.md` and `design.md`; mock-backed checks do not prove real integration.
- A gap is a new slice or ticket (back to `/sdlc:plan`), not a silent fix. No document records the acceptance; it goes in the response and the tracker if the owner uses one.

**Handoff:** end with the exit report ([Workflow Control §6](../../references/workflow-control.md#6-exit-report)); `Next` names exactly one command and is not run. After `accept`, `Next` is `/sdlc:spec <next FEAT in catalog order> behavior`.
