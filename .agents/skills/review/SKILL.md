---
name: review
description: Assess a built feature slice, ticket or lane A branch against its approved spec set and design in one gated step (assess), producing the requirement matrix, layer conformance, classified findings, the reviewed SHA and a verdict, recorded after the owner confirms it as a review record bound to that SHA, by running the code-review skill with entry checks; use only when the owner invokes a review step.
argument-hint: "<TICKET-ID|branch> assess"
disable-model-invocation: true
---

# Review

**Invocation:** $ARGUMENTS

Decide, with evidence, whether a built change does exactly what was approved and is ready for a pull request. This skill is a **router** over [code-review](../code-review/SKILL.md), which holds the method and can also be called on its own (`/sdlc:code-review <change>`). It runs between `build` and `ship`, and again after every fix.

Shared rules: [Workflow Control](../../references/workflow-control.md), [Lanes and Stages](../../references/lanes-and-stages.md) (stage 8, finding classes), [Work Items and Evidence](../../references/work-items-and-evidence.md).

## Steps

| Invocation | Runs | Produces (in the response) | Requires | Result |
|---|---|---|---|---|
| `/sdlc:review <ID> assess` | [code-review](../code-review/SKILL.md) §1–§4 as a **code review**, read-only for code | requirement matrix, API/data/UI conformance tables, findings by class, what could not be verified, **reviewed SHA**, verdict; after the owner confirms: the **review record** `reviews/<ID>-<sha7>.md` ([template](assets/review-record-template.md)) | lane B: no task of the ticket `TODO` and `/sdlc:build <ID> check` passed at the current HEAD; lane A: a branch with the change and its verification | *ready for PR* → `/sdlc:ship <ID> pr`; *changes required* → `/sdlc:build <ID> run` |

`<ID>` is a ticket ID `FEAT-NNN-TNN`, or a branch name for lane A.

## Step rules

1. **Entry check.** Identify base and head, confirm no task in the ticket's `#### Tasks` table is `TODO` (each is `IN-REVIEW`, `DONE` or `CANCELLED`), and confirm the last `build check` (or lane A verification) ran at this HEAD. The review covers the ticket as a whole, all its tasks together. If HEAD moved since, ask for a new `build check` first.
2. **First review or delta.** If this ID was already assessed at an earlier SHA, review only `<reviewed-sha>..HEAD` as a *delta review* and say which rows of the previous matrix changed. Otherwise review the whole change.
3. **Independent.** The review changes no code and fixes nothing, and the session that wrote the code does not judge it. If this session built or fixed the change, stop before reading the diff and ask the owner to run the same command in a new session; only the owner may decide to continue here, and the record then says so under *Not verified*. In the reviewing session, prepare the inputs, then run `code-review` on them:
   - the full diff: `mkdir -p .sdlc/review && git diff <base> <head> > .sdlc/review/<ID>.diff`, both SHAs, the changed-file list, the ticket's `#### Reuse` table and the previous record;
   - when UI files changed or `@ui` ACs are in scope: the [browser-check](../browser-check/SKILL.md) rows of `build check` at this SHA. If they are missing or from another SHA, run it now.
   Judge the diff and the sources, not the builder's account of them (handoff, commit messages, PR text). Check the result before the gate: every axis accounted for, every changed file covered, every finding verified. Complete what is missing. The only file this step writes is the review record (step 6).
4. **Sources only.** Every finding cites the spec set, the design, an ADR, a `CV-` rule or a concrete defect. A finding that changes behavior or scope is an amendment: it may be fixed on the same branch, named in the record and the PR body ([Workflow Control §7](../../references/workflow-control.md#7-amending-an-approved-artifact)), never as a silent quick fix.
5. **Gate.** Present the matrix, findings (Blockers first), verdict, the full reviewed and base SHAs, and the record that will be written. For each Should fix ask: fix, or defer with a reason? Until the owner answers, the verdict is *changes required*. Accepting a Should-fix as Deferred, or waiving a delta review, is the owner's decision; the owner confirms the verdict in words.
6. **Record (lane B).** After the owner confirms, write `<feature folder>/reviews/<ID>-<first 7 of the reviewed SHA>.md` from the [template](assets/review-record-template.md): `Kind` full or delta, both SHAs in full, the verdict, `Confirmed: <date> (<owner>)`, `Format: 2`, the matrix, findings, deferrals with the owner's reason, what was not verified, the review coverage, the browser evidence, for a delta the outcome of each previous finding, and the *Manual checks* table: each manual item of design §10 with the result, verifier and date the verifier gave (ask them; never fill it in yourself). A *changes required* verdict is recorded too, so its fix obligations survive the session. Commit the record alone on the item's branch, subject `docs(review): <verdict> at <sha7> [<ID>]` (the gate asks for that commit); for a ticket, the same commit sets its State in `tickets.md` to `IN-REVIEW` (it stays there during fixes) and, when the verdict is *ready for PR*, every `IN-REVIEW` task to `DONE` (with the github tracker, their sub-issues close as completed), and with the github tracker its issue is relabeled `status:in-review` ([GitHub tracker](../../references/trackers/github.md)). Never edit a record afterwards; a later review is a new file. Run `check-evidence.mjs` and report it. Lane A (no feature folder) records the same content in the PR body instead, with the lines `**Reviewed:** <full SHA>` and `**Verdict:** <verdict>` that `ship pr` binds to the head (`check-lane.mjs`).
7. **Binding.** Records form a chain: a delta's or waiver's `Base` is the SHA the previous record reviewed, back to a full review that starts at the merge base. `check-artifacts.mjs` rejects a gap, an unanswered finding, and a `security` or `ui` axis not *checked* when the range touches such files. The record holds for the PR only while every commit after the reviewed SHA touches evidence records alone (a change to Markdown only warns). Any other commit, a merge of the base branch or a rebase needs a delta review, or an owner **waiver**: a record with `Kind: waiver`, `Reviewed` the new head, `Base` the last reviewed SHA and a `Risk:` line naming the unreviewed range and residual risk. `/sdlc:ship <ID> pr` checks this before the PR is opened, not CI.

**Handoff:** end with the exit report ([Workflow Control §6](../../references/workflow-control.md#6-exit-report)); `Next` names exactly one command and is not run.
