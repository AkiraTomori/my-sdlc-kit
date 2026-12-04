---
name: review
description: Assess a built feature slice, ticket or lane A branch against its approved spec set and design in one gated step (assess), producing the requirement matrix, layer conformance, classified findings, the reviewed SHA and a verdict, by running the code-review skill with entry checks; use only when the owner invokes a review step.
argument-hint: "<FEAT-ID|TICKET-ID|branch> assess"
disable-model-invocation: true
---

# Review

**Invocation:** $ARGUMENTS

Decide, with evidence, whether a built change does exactly what was approved and is ready for a pull request. This skill is a **router** over [code-review](../code-review/SKILL.md), which holds the method and can also be called on its own (`/sdlc:code-review <change>`). It runs between `build` and `ship`, and again after every fix.

Shared rules: [Workflow Control](../../references/workflow-control.md), the project's `AGENTS.md` (§5.2 stage 8, §5.3 finding classes).

## Steps

| Invocation | Runs | Produces (in the response) | Requires | Result |
|---|---|---|---|---|
| `/sdlc:review <ID> assess` | [code-review](../code-review/SKILL.md) §1–§4 as a **code review**, read-only | requirement matrix, API/data/UI conformance tables, findings by class, what could not be verified, **reviewed SHA**, verdict | lane B: `/sdlc:build <ID> check` passed at the current HEAD; lane A: a branch with the change and its verification | *ready for PR* → `/sdlc:ship <ID> pr`; *changes required* → `/sdlc:build <ID> run` |

`<ID>` is a feature ID, a ticket ID `FEAT-NNN-TNN`, or a branch name for lane A.

## Step rules

1. **Entry check.** Identify base and head, and confirm the last `build check` (or lane A verification) ran at this HEAD. If HEAD moved since, ask for a new `build check` first.
2. **First review or delta.** If this ID was already assessed at an earlier SHA, review only `<reviewed-sha>..HEAD` as a *delta review* and say which rows of the previous matrix changed. Otherwise review the whole change.
3. **Independent.** The review is read-only and does not fix anything. It runs in a separate context (`code-review` forks the Explore agent); the `code_reviewer` agent may be used instead.
4. **Sources only.** Every finding cites the spec set, the design, an ADR, a `CV-` rule or a concrete defect. A finding that changes behavior or scope goes back to `/sdlc:spec` or `/sdlc:plan` as an amendment, not into a quick fix.
5. **Result.** Present the matrix, findings (Blockers first) and verdict. Nothing is recorded in project documents; the reviewed SHA and findings travel to the PR in `/sdlc:ship <ID> pr`. Accepting a Should-fix as Deferred, or waiving a delta review, is the owner's decision.

**Handoff:** end with the exit report ([Workflow Control §6](../../references/workflow-control.md#6-exit-report)); `Next` names exactly one command and is not run.
