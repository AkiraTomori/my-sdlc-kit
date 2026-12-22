---
name: build
description: Build one approved feature slice or ticket in gated steps (prepare, run, check), producing a reuse inventory and test plan, test-first code and verification evidence, by running the implement, clean-code, tdd, simplify and verify skills with entry checks; use only when the owner invokes a build step.
argument-hint: "<TICKET-ID> <prepare|run|check>"
disable-model-invocation: true
---

# Build

**Invocation:** $ARGUMENTS

Deliver an approved design (or one of its tickets) as code. This skill is a **router** over [implement](../implement/SKILL.md): each step runs specific sections of it and of the skills it uses, and stops at a gate. `implement` can still be called on its own, for example in lane A.

Shared rules: [Workflow Control](../../references/workflow-control.md), [Lanes and Stages](../../references/lanes-and-stages.md) (stages 5–7), [Git Publication](../../references/git-publication.md).

## Steps

| Invocation | Runs | Produces (in the response) | Requires | Gate |
|---|---|---|---|---|
| `/sdlc:build <ID> prepare` | [implement](../implement/SKILL.md) §1–§4: entry check, read, **reuse inventory** ([clean-code](../clean-code/SKILL.md) §1), **test plan** ([tdd](../tdd/SKILL.md) Phases 0–1) | test plan; the **reuse inventory** and the ticket's **tasks** (`FEAT-NNN-TNN-KNN`) written into `tickets.md` | on the **merged baseline**: spec set complete, design **APPROVED**, `docs/environment.md` **Approved**, `tickets.md` Approved, the ticket `READY` and its dependencies `DONE` (`check-baseline.mjs --item <ID>` exits 0) | **owner** confirms the plan |
| `/sdlc:build <ID> run` | [implement](../implement/SKILL.md) §5–§6: increments with [tdd](../tdd/SKILL.md) Phases 2–4, [clean-code](../clean-code/SKILL.md) §2, layer conformance (UI via [frontend-ui-design](../frontend-ui-design/SKILL.md), [ui-styling](../ui-styling/SKILL.md) when the stack uses Tailwind/shadcn), then [simplify](../simplify/SKILL.md) | code and tests on the ticket branch, task by task; each finished task set `IN-REVIEW` | `prepare` confirmed | none: next is check |
| `/sdlc:build <ID> check` | [implement](../implement/SKILL.md) §7–§8: requirement matrix ([spec-compliance](../code-review/references/spec-compliance.md)), [tdd](../tdd/SKILL.md) Phase 5, [verify](../verify/SKILL.md) final gate; [browser-check](../browser-check/SKILL.md) when UI changed | matrix, browser evidence, TDD summary, verification at a recorded SHA | `run` finished | none: next is `/sdlc:review <ID> assess` |

`<ID>` is a ticket ID `FEAT-NNN-TNN`. A feature is never built as a whole; a small one has a single ticket.

## Step rules

- **prepare** writes no production code. Each test-plan item carries its method from `design.md` §10 (`test-first` by default; `test-after` and `manual` only with the reason approved there; a `manual` item names its verifier and procedure). If the test plan differs from `design.md` §10, the difference is shown at the gate. A plan the owner changed is the plan. A dependency that is not `DONE` blocks the step unless the owner's `OVERRIDE <TICKET> allow-work` naming it is merged ([Work Items and Evidence §3](../../references/work-items-and-evidence.md#3-overrides-waivers-and-cancellation)). Run `check-baseline.mjs --item <ID> <project-root>` first and report its output and baseline SHA; exit 1 stops the step (`Next` names what must merge), exit 3 makes it *blocked*, never a fallback to local files. After the owner confirms the plan, create the item's branch (`<type>/<ITEM-ID>-<slug>`) and in its first commit set the ticket's State to `IN-PROGRESS` and add its `#### Tasks` and `#### Reuse` tables (nothing else in `tickets.md` changes); with the github tracker, relabel its issue `status:in-progress` ([GitHub tracker](../../references/trackers/github.md)).
- **Tasks** are the ticket's children. `prepare` splits the ticket into tasks in design §11 order, each the smallest increment that ends green: `FEAT-NNN-TNN-KNN`, the ACs (and §11 step) it covers, the failing test it starts from (or `manual: <verifier>` / `test-after: <reason>` as §10 allows), and State `TODO`. They go into the ticket's details in `tickets.md` as a `#### Tasks` table ([template](../to-tickets/assets/tickets-template.md)), in the same commit that sets the ticket `IN-PROGRESS`. Every AC of the ticket is covered by a task. Tasks share the ticket's branch, PR and review; they are never built, reviewed or merged on their own. With the github tracker each task is a sub-issue of the ticket's issue, created at `prepare` and closed with the commit that finishes or cancels it; the table's *Issue* column holds `#N` ([GitHub tracker](../../references/trackers/github.md#tasks-as-sub-issues)).
- **run** follows the confirmed plan and design §11 order, test-first, one task at a time: its test fails, the change makes it pass, the task is set `IN-REVIEW` in the commit that finishes it (never `DONE`: only the ticket's review makes a task `DONE`). A task that turns out unnecessary is `CANCELLED` with its reason in the Covers cell; its ACs move to another task. New code the *Reuse* table does not list is searched for first, then gets its row in the same commit. A new behavior found on the way becomes a new task with its source; a changed expectation or scope stops the step and goes back to the owner (or to `/sdlc:spec` as an amendment). A hard failure goes to [diagnose](../diagnose/SKILL.md), which does not by itself permit a fix outside the slice.
- **check** runs when every task is `IN-REVIEW`, `DONE` or `CANCELLED` (no `TODO` left; after *changes required*, the fix tasks too), and reports only checks that actually ran, with the SHA. When UI files changed or the ticket has `@ui` ACs, it runs `browser-check` at that SHA for the review to use. When the diff touches a boundary named in [security-review](../security-review/SKILL.md), go through its controls before asking for a review. A `manual` item is not done until its verifier confirmed it; list it as *awaiting <verifier>* for the review step, which records the confirmation. Any requirement row that is not *Implemented* with a test, or a red gate, sends the work back to `run`.
- Running a migration against a database with data, new external resources, production writes and destructive actions always need the owner's separate approval. Committing on the slice branch needs the owner's go-ahead; commit subjects end with `[<ITEM-ID>]` ([Git Publication §2](../../references/git-publication.md#2-commits-and-pull-requests)). Pushing, PRs and merges belong to `/sdlc:ship`.

**Handoff:** end with the exit report ([Workflow Control §6](../../references/workflow-control.md#6-exit-report)); `Next` names exactly one command and is not run.
