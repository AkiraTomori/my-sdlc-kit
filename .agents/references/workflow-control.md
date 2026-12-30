# Workflow Control

Shared rules for every workflow skill in this plugin: `setup`, `product`, `architect`, `scaffold`, `spec`, `plan`, `build`, `review` and `ship`. The read-only `guide` explains them. Capability skills (`grill`, `design`, `implement`, `tdd`, `code-review`, `pr`…) hold the methods; workflow steps run named parts of them and add entry checks and gates. Capability skills can be called on their own, but in lane B calling one directly never skips a workflow gate. A skill's own `SKILL.md` and step files say **what** a step produces; this file says **how any step runs**. When a step file and this file disagree, stop and report it: do not pick one silently.

The project's values (*Project settings*) are in `sdlc.config.json`, which scripts and CI read, and in the table of that name in `AGENTS.md`; the config wins for a value both hold. A project without the file keeps every setting in `AGENTS.md`; [Lanes and Stages](lanes-and-stages.md) says when each step applies. No reference grants authority the owner has not given.

## 1. Invocation

A workflow step is invoked as:

```
/sdlc:<skill> [<ITEM-ID>] <step>
```

- `<ITEM-ID>` is a stable work-item ID ([IDs and Traceability](ids-and-traceability.md)). `spec` and `plan` take a feature ID such as `FEAT-003`; `build`, `review` and `ship` take a ticket ID (`FEAT-003-T02`), and `ship accept|release` a feature ID; `review` and `ship` also take a branch for lane A. `setup`, `product`, `architect` and `scaffold` work on the whole project and take no item ID.
- The phases run in this order: `setup` (configure → verify, once) → `product` (proposal → prd → catalog) → `architect` (domain → system → stack → data → ui → conventions → tests) → `scaffold` (runtime → tests → ci; its PR merged) → per feature: `spec` (behavior → api → data → ui → check) → `plan` (strategy → review → tickets) → `build` (prepare → run → check, per ticket and task by task) → `review` (assess) → `ship` (pr; then accept for the feature). A later phase never starts before the earlier one is approved, except that an approved later artifact may be amended after an earlier amendment (§7).
- `<step>` is one of the steps listed in the skill's **Steps** table.
- One invocation runs **one** step. Never run a second step, even when it looks obvious.
- If the input does not match the accepted form, print the accepted form and the list of steps, change nothing, and stop.
- `<plugin>` in a command is the folder of the installed `sdlc` plugin, the one holding `skills/`, `references/`, `scripts/` and `templates/` (`claude plugin list` shows where `sdlc@sdlc-kit` is read from). The kit is never part of the project.
- The validators (`<plugin>/scripts/check-*.mjs`) only report: every finding is a warning and they exit 0. A step reports their output at its gate and goes on; the owner decides what to fix. A non-zero exit means the check could not run (bad usage, a missing folder, GitHub or the remote unreadable): say so; it is never a pass.

## 2. The step contract

Every step runs these six phases in order. Skipping a phase is a defect in the step, not a shortcut.

| # | Phase | What must be true before moving on |
|---|---|---|
| 1 | **Entry check** | Every prerequisite listed in the step file holds, verified from files (status lines, approvals), not from memory or chat; where the step says so, from the **merged baseline** ([Git Publication](git-publication.md#1-branches-and-the-merged-baseline)), not the working tree. A failed prerequisite stops the step with a report naming the missing prerequisite and the step that produces it. |
| 2 | **Read set** | Every file in the step's *Must read* list has been read. Files in *Read when* were read if their condition holds. State in the report which conditional files were read and why. |
| 3 | **Applicability** | The step decides whether it applies, using the record the earlier step made (for `spec`, the Specification Set table in `spec.md`). Not applicable → report the recorded basis, create no artifact, end the step. An unknown answer is **not** "not applicable": it is an open decision. |
| 4 | **Work** | The artifact is drafted from its template. Capability skills named by the step are loaded and followed for their part. Facts are looked up in the repository; only decisions go to the owner. |
| 5 | **Self-check** | Every item in the step's checklist is checked and marked pass or fail, and the validator is run on the working tree when the step names it, **before anything is committed**. Everything it reports about this step's document is fixed in one pass, or turned into an open decision, before the gate. |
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
- An approved artifact is **frozen**. Later edits are amendments (§7).
- Recording approval does not authorize a commit, push, PR, merge or migration. Those follow [Git Publication](git-publication.md) and need the owner's authorization for that action.
- Review and acceptance outcomes are recorded as **evidence records** ([Work Items and Evidence](work-items-and-evidence.md#2-evidence-records)): `reviews/<ITEM>-<sha7>.md` and `acceptance.md`, each with `Confirmed`/`Status` naming the owner and date, bound to a full commit SHA and never edited afterwards.

## 6. Exit report

Close every step, approved or not, with this report when the human sends `END` (§8). The same block, with `Result: awaiting approval`, ends the gate message:

```
Step: /sdlc:<skill> [<ITEM-ID>] <step>
Result: approved | awaiting approval | blocked | not applicable
Artifacts: <paths and their status>
Checks: <passed / failed / skipped / not run>
Open decisions: <OD IDs or "none">
Next: /sdlc:<skill> [<ITEM-ID>] <next step>   (exactly one; do not run it)
```

When the result is *blocked*, `Next` is the command that resolves the blocker, or "owner decision: <OD-ID>".

## 7. Amending an approved artifact

**Fix it where you are.** When work in progress shows that an approved document needs a change, or that something new must be added, make the change on the branch at hand, inside whatever step is running, and let it ride in that branch's PR. Never go back to an earlier branch or open a PR only for it.

- **Small** (a wording or typo fix, a corrected fact, a clarification, anything that alters no acceptance criterion, rule, contract or scope): edit it and name it in the exit report and the PR body (*file, section, what changed*). No stop, no extra step, no new gate; the approval stands.
- **Larger** (a new or changed requirement, rule, contract, data change, screen or scope): name it at the current step's gate as an amendment (*file, section, what changed and why*), keep existing IDs, add new IDs for new obligations, and mark withdrawn ones `Withdrawn YYYY-MM-DD: <reason>`. The owner's approval at that gate covers the amendment too; it still lands in the current PR.
- When unsure which it is, ask the owner in one line and follow the answer.

The owner may instead ask for the full route below, for a change big enough to deserve its own pass:

1. Stop the dependent work. Name the approved artifact, the exact section, and why it must change.
2. List every downstream artifact that depends on the changed IDs (use the coverage tables).
3. Return to the step that owns the artifact (`/sdlc:spec <FEAT> <owning step>`). Keep existing IDs; add new IDs for new obligations; mark withdrawn items `Withdrawn YYYY-MM-DD: <reason>` instead of deleting them.
4. The amended artifact goes through its gate again. Downstream artifacts keep their status. At that gate, list the ones that cite a changed ID and say for each whether it still holds; the **owner** decides which to amend, and only those go through their own gate again. A wording change that alters no obligation reopens nothing.

Possible staleness is detected, not remembered. These are **warnings**: they block no step and no PR.
- an Approved `spec.md` records `Basis:`, a fingerprint of its catalog entry and the PRD entries it claims; `check-foundation.mjs` warns when they change. If the spec still holds, set `Basis:` to the new value; its approval stands;
- a document approved before one it builds on was last approved: foundation documents (`check-foundation.mjs`), the spec set (`check-spec.mjs`), `design.md` and `tickets.md` (`check-status.mjs`).

Never change what an approved upstream artifact requires silently, just to make a downstream step fit: every amendment is named at a gate or in the PR body.

## 8. Sessions, markers and handoff

A session has **at most one open step**, and a worktree has one coordinating session. Parallel tickets use separate worktrees (`git worktree add`), each with its own session and branch; agree ownership before two sessions write to the same branch.

| Marker | Who writes it | When |
|---|---|---|
| `BEGIN /sdlc:<phase> [<ID>] <step>` | the agent | first line of the first response to a valid new invocation |
| `DURING /sdlc:<phase> [<ID>] <step>` | the agent | first line of every later response while that step is open: feedback rounds, the gate, approved writes, a resume |
| `END /sdlc:<phase> [<ID>] <step>` | **the human only** | closes the step |

- The step stays open through its gate and its approved writes. Approval is still the owner's statement in words, recorded in the artifact's status line (§5); `END` records nothing and authorizes nothing beyond what was already approved.
- When the human sends the matching `END`, finish only the actions already authorized, then print the exit report (§6) with its one `Next` command, and wait. Never send `END`, start the next step or treat elapsed time as `END`.
- A new `/sdlc:` invocation while a step is open is not run: name the open step and ask the human to `END` it first (or to say that the new invocation restarts it).
- Read-only `/sdlc:guide` and capability skills called on their own (lane A) use no markers and open no step.
- **Handoff:** to carry an open step to another session, the owner asks for `/sdlc:handoff`, which writes `.sdlc/HANDOFF.md` in the worktree (ignored by git). The new session verifies the handoff's claims against the repository, then continues the open step with `DURING`; a fresh or restarted invocation uses `BEGIN`.
