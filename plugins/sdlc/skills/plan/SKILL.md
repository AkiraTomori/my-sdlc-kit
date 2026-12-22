---
name: plan
description: Plan one specified feature's delivery in gated steps (design, review, tickets), producing an approved design.md and optionally tickets, by running the design, code-review and to-tickets skills with entry checks; use only when the owner invokes a plan step for a feature ID.
argument-hint: "<FEAT-ID> <strategy|review|tickets>"
disable-model-invocation: true
---

# Plan

**Invocation:** $ARGUMENTS

Turn an approved specification set into an approved design (and, when the work is too big for one slice, tickets). This skill is a **router**: each step checks its entry conditions, runs the named parts of a capability skill, and closes with a gate. The method lives in the capability skills, which can also be called on their own.

Shared rules: [Workflow Control](../../references/workflow-control.md), [IDs and Traceability](../../references/ids-and-traceability.md), [Artifact Layout](../../references/artifact-layout.md), [Lanes and Stages](../../references/lanes-and-stages.md) (stages 2–4, slice size) and the [design template](../design/assets/design-template.md).

## Steps

| Invocation | Runs | Produces | Requires | Gate |
|---|---|---|---|---|
| `/sdlc:plan <FEAT> strategy` | [design](../design/SKILL.md) (all), with [database](../database/SKILL.md) / [frontend-ui-design](../frontend-ui-design/SKILL.md) only for choices the spec set leaves open | `docs/features/FEAT-NNN-<slug>/design.md` in **Proposed** | `/sdlc:spec <FEAT> check` passed | none: next is review |
| `/sdlc:plan <FEAT> review` | [code-review](../code-review/SKILL.md) *Design review*, then fold findings into the design | design with review round in its header; **owner approval** recorded | `design.md` Proposed | **owner** approves the design |
| `/sdlc:plan <FEAT> tickets` | [to-tickets](../to-tickets/SKILL.md) | `tickets.md` in the feature folder ([template](../to-tickets/assets/tickets-template.md)) with `FEAT-NNN-TNN` IDs, ACs, dependencies and an initial State per ticket | design **Approved** | **owner** approves the breakdown |

Order: **strategy → review → tickets**. The strategy is written in `design.md` (the step was called `design` before; that name is still understood). Every feature is built as tickets: a small feature gets one ticket that owns every AC; the slice-size check decides how many. Build, review and ship always take a ticket ID.

## Step details

### strategy

1. **Entry check:** the spec set is complete (`/sdlc:spec <FEAT> check` result, or run `check-spec.mjs --complete` and report it). Missing → stop; `Next` is the spec step that owns the gap.
2. **Read:** `spec.md` (ACs in scope), `api.md`, `data-impact.md`, `ui.md`, the blueprint documents and ADRs they cite, `test-strategy.md`, `docs/conventions/patterns.md` when it exists, and the code in the modules the slice touches.
3. **Work:** follow [design](../design/SKILL.md) steps 1–8 with the project's layout. Link the spec set; never restate it. The test budget (§10) follows `test-strategy.md` and names existing tests to extend.
4. **Self-check:** every AC in scope is mapped (§2); every need is reuse, extend or new with evidence (§14); non-goals stated; owner decisions listed with recommendations; slice-size check done.
5. **Close:** present the design as **Proposed**. No approval is requested yet.

### review

1. **Entry check:** `design.md` is Proposed.
2. **Work:** run [code-review](../code-review/SKILL.md) as a *design review* (read-only). Classify findings (Blocker / Should fix / Deferred), fold accepted ones into the design, increase the round count in the header. Repeat while Blockers remain; a third round is a signal to discuss splitting or missing requirements with the owner.
3. **Gate:** present the final design, the findings and how each was handled, and the decisions the owner must choose. Only the owner's explicit statement approves; record `APPROVED <date>` and the chosen D-items in the header. The design is then frozen.

### tickets

1. **Entry check:** design **Approved**. Always runs; the slice-size check ([Lanes and Stages §6](../../references/lanes-and-stages.md#6-slice-size)) decides whether that is one ticket or several.
2. **Work:** follow [to-tickets](../to-tickets/SKILL.md). Each ticket `FEAT-NNN-TNN` is a vertical slice with its ACs, dependencies and completion criteria, mapped to design §11 order.
3. **Self-check:** run `check-status.mjs`: every active AC in exactly one ticket, dependencies exist and form no cycle, each State is `READY` or `BLOCKED` as its dependencies say.
4. **Gate:** the owner approves the breakdown; record `Status: Approved <date> (<owner>)`. Every column except State is then frozen. New work later is a new ticket with an `Added:` line (the owner's approval of that ticket; `Status:` stays Approved); a repair of a failed post-merge check also has a `Repairs:` line ([Git Publication §7](../../references/git-publication.md#7-verify-delivery-repair-a-failed-post-merge-check)); a withdrawn ticket is `CANCELLED` with a `Cancelled:` line. Then publish per the tracker in *Project settings*: local needs nothing more; github creates one issue per ticket and records `- **Issue:** #N` in `tickets.md` ([GitHub tracker](../../references/trackers/github.md)), then runs `check-tracker.mjs`. `tickets.md` stays the record the validators read.

Planning does not authorize code, migrations, commits or PRs. The spec set, design and `tickets.md` share the branch `docs/FEAT-NNN-<slug>` (commit subjects `docs(plan): <summary> [FEAT-NNN]`, [Git Publication §2](../../references/git-publication.md#2-commits-and-pull-requests); a later ticket addition or repair uses the same branch name and format); before the first push run `check-artifacts.mjs --base origin/<default> --head HEAD --branch <branch> .`. When the owner asks, open its PR after the last plan gate. Build starts only once it is merged ([Git Publication §1](../../references/git-publication.md#1-branches-and-the-merged-baseline)).

**Handoff:** end with the exit report ([Workflow Control §6](../../references/workflow-control.md#6-exit-report)); `Next` names exactly one command and is not run.
