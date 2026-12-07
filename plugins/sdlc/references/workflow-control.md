# Workflow Control

Shared rules for every workflow skill in this plugin: `product`, `architect`, `scaffold`, `spec`, `plan`, `build`, `review` and `ship`. The read-only `guide` explains them. Capability skills (`grill`, `design`, `implement`, `tdd`, `code-review`, `pr`…) hold the methods; workflow steps run named parts of them and add entry checks and gates. Capability skills can be called on their own, but in lane B calling one directly never skips a workflow gate. A skill's own `SKILL.md` and step files say **what** a step produces; this file says **how any step runs**. When a step file and this file disagree, stop and report it: do not pick one silently.

The project's `AGENTS.md` remains the authority for lanes, approval owners and permissions. This file never grants authority that `AGENTS.md` does not.

## 1. Invocation

A workflow step is invoked as:

```
/sdlc:<skill> [<ITEM-ID>] <step>
```

- `<ITEM-ID>` is a stable work-item ID ([IDs and Traceability](ids-and-traceability.md)). `spec` and `plan` take a feature ID such as `FEAT-003`; `build`, `review` and `ship` take a feature or ticket ID (`FEAT-003-T02`); `review` and `ship` also take a branch for lane A. `product`, `architect` and `scaffold` work on the whole project and take no item ID.
- The phases run in this order: `product` (proposal → prd → catalog) → `architect` (domain → system → stack → data → ui → conventions → tests) → `scaffold` (runtime → tests → ci; its PR merged) → per feature: `spec` (behavior → api → data → ui → check) → `plan` (design → review → tickets) → `build` (prepare → run → check) → `review` (assess) → `ship` (pr; then accept for the feature). A later phase never starts before the earlier one is approved, except that an approved later artifact may be amended after an earlier amendment (§8).
- `<step>` is one of the steps listed in the skill's **Steps** table.
- One invocation runs **one** step. Never run a second step, even when it looks obvious.
- If the input does not match the accepted form, print the accepted form and the list of steps, change nothing, and stop.

## 2. The step contract

Every step runs these six phases in order. Skipping a phase is a defect in the step, not a shortcut.

| # | Phase | What must be true before moving on |
|---|---|---|
| 1 | **Entry check** | Every prerequisite listed in the step file holds, verified from files (status lines, approvals), not from memory or chat; where the step says so, from the **merged baseline** (§9), not the working tree. A failed prerequisite stops the step with a report naming the missing prerequisite and the step that produces it. |
| 2 | **Read set** | Every file in the step's *Must read* list has been read. Files in *Read when* were read if their condition holds. State in the report which conditional files were read and why. |
| 3 | **Applicability** | The step decides whether it applies, using the record the earlier step made (for `spec`, the Specification Set table in `spec.md`). Not applicable → report the recorded basis, create no artifact, end the step. An unknown answer is **not** "not applicable": it is an open decision. |
| 4 | **Work** | The artifact is drafted from its template. Capability skills named by the step are loaded and followed for their part. Facts are looked up in the repository; only decisions go to the owner. |
| 5 | **Self-check** | Every item in the step's checklist is checked and marked pass or fail, and the validator is run when the step names it. A failing item is fixed or turned into an open decision before the gate. |
| 6 | **Gate** | The candidate is presented to the owner in the gate format below. Nothing is recorded as approved until the owner says so in words. |

## 3. Facts, decisions and open questions

- A **fact** can be found in the repository, its documents or its tools. Finding it is the agent's job. Never ask the owner for a fact.
- A **decision** changes behavior, scope, a contract, data or cost. Only the owner makes it. Propose a recommendation and the cost of declining it.
- An unresolved decision is written into the artifact's *Open Decisions* section with an ID (`OD-NN`). A step cannot pass its gate while an `OD` that blocks it is open.
- Use `/sdlc:grill` when several connected decisions are open at once; use `/sdlc:sign-off` to frame one consequential choice.

## 4. Gate format

Present the gate as one message, in this order:

1. **Candidate**: paths of the files created or changed, and the base commit they were drafted against.
2. **What it decides**: a short list of the behavior, contract or data decisions the artifact makes.
3. **Coverage**: the traceability result for this step (which IDs are covered, which are not and why).
4. **Checks**: each self-check item and validator run, marked `passed`, `failed`, `skipped (reason)` or `not run (reason)`.
5. **Open decisions**: every open `OD`, marked *blocking* or *non-blocking*.
6. **Requested approval**: exactly what the owner is asked to approve, and any write that follows from it (for example "set Status to Approved in `api.md`").

Then wait. Requested changes are applied, affected checks are rerun, and a new gate is presented. If the content changes after approval, the approval no longer holds: present it again.

## 5. Recording approval

- Approval is recorded **only** in the artifact's status line, as `Approved YYYY-MM-DD (<owner>)`, and only after the owner's explicit statement. A draft, a passing validator or earlier code is never approval.
- An approved artifact is **frozen**. Later edits are amendments (§8).
- Recording approval does not authorize a commit, push, PR, merge or migration. Those follow `AGENTS.md`.
- Review and acceptance outcomes are recorded as **evidence records** ([Artifact Layout](artifact-layout.md)): `reviews/<ITEM>-<sha7>.md` and `acceptance.md`, each with `Confirmed`/`Status` naming the owner and date, bound to a full commit SHA and never edited afterwards.

## 6. Exit report

End every step, approved or not, with:

```
Step: /sdlc:<skill> [<ITEM-ID>] <step>
Result: approved | awaiting approval | blocked | not applicable
Artifacts: <paths and their status>
Checks: <passed / failed / skipped / not run>
Open decisions: <OD IDs or "none">
Next: /sdlc:<skill> [<ITEM-ID>] <next step>   (exactly one; do not run it)
```

When the result is *blocked*, `Next` is the command that resolves the blocker, or "owner decision: <OD-ID>".

## 7. Work-item state

A ticket's State lives in the State column of `tickets.md`; it is a claim that `check-status.mjs` checks against evidence on disk, and CI runs it on every PR.

| State | Set by | Requires |
|---|---|---|
| `READY` / `BLOCKED` | `plan tickets` at approval | `READY` only when every dependency is `DONE` |
| `IN-PROGRESS` | `build prepare`, on the ticket's branch | design APPROVED, breakdown Approved, `docs/environment.md` Approved, every dependency `DONE` |
| `IN-REVIEW` | `review assess`, with the review record | — (stays during fixes) |
| `DONE` | `ship pr`, in the ticket's PR | a *ready for PR* review record of the ticket; true on the default branch only once merged |
| `CANCELLED` | the owner | a `Cancelled: <date> (<owner>): <reason>` line; a cancelled dependency stays unsatisfied |

A feature without tickets is one slice; its stage is derived from its evidence (design, review record, `acceptance.md`). A feature is accepted when an Approved `acceptance.md` is on the default branch, which requires every ticket `DONE` or `CANCELLED`. Read states from the default branch when deciding what may start.

## 8. Amending an approved artifact

When later work shows that an approved artifact is wrong or incomplete:

1. Stop the dependent work. Name the approved artifact, the exact section, and why it must change.
2. List every downstream artifact that depends on the changed IDs (use the coverage tables).
3. Return to the step that owns the artifact (`/sdlc:spec <FEAT> <owning step>`). Keep existing IDs; add new IDs for new obligations; mark withdrawn items `Withdrawn YYYY-MM-DD: <reason>` instead of deleting them.
4. The amended artifact goes through its gate again. Every downstream artifact whose coverage cites a changed ID returns to *Draft* and passes its own gate again.

Never edit an approved upstream artifact from inside a downstream step to make the downstream step fit.

## 9. Merged baseline and branches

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
- A warning that a local copy differs from the merged one means the build follows the merged version; a needed change is an amendment at its owning step (§8).
