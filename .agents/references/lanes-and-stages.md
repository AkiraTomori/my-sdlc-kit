# Lanes and Stages

*When* each workflow step runs and *what must exist at the end* of it. Skills say *how* to do a step; [Workflow Control](workflow-control.md) says how any step runs. Project values this file refers to (the owner, code folders, the verify command) come from the *Project settings* (`sdlc.config.json` and `AGENTS.md`) and from `docs/environment.md`.

## 1. Classify: pick a lane

A project without an approved PRD, catalog, blueprint and environment starts with the foundation stages (§4) before any lane B work. Pick a lane **before the first edit**; a wrong lane breaks every later stage, so classification is checked, not trusted.

**Classification checklist.** Answer each trigger *yes* or *no* for the change as asked, and show the answers to the owner:

| Trigger | Typical paths |
|---|---|
| API or contract change | contract files (`openapi*`, `*.proto`, `*.graphql`), public interfaces |
| Database, migration or persisted data shape | `**/migrations/**`, schema files |
| Security, authentication or authorization | `**/auth/**`, permission rules |
| Ownership or persistence semantics | who owns or keeps a record, deletion, retention |
| Concurrency, locking or versioning | races, optimistic versions, idempotency |
| Architecture (new module, dependency or infrastructure) | lockfiles, new packages or services |
| New or changed product behavior | anything a user, operator or consumer can observe |

Any *yes*, or any doubt, makes it **lane B**. All *no* allows lane A. A lane A change that touches the project's code folders is confirmed by the owner before the first edit. Mid-way, a change that hits a trigger stops and is reclassified; it is never finished as lane A.

**Enforcement.** CI's *SDLC Artifacts Gate* runs `check-lane.mjs` on every PR. A branch without an item ID (other than `docs/…` and `chore/scaffold`) is lane A, and it fails when it:
- changes a lane B path: the built-in list (lockfiles, migrations, contract and schema files, `auth/` folders) plus the project's `laneBPaths` in `sdlc.config.json` (renames count by both names), unless the PR body carries the owner's `Override: <UTC>Z lane-a (<owner>): <reason>` (for example a security bump of a dependency);
- has a PR body without `Lane: A — <reason>` or without a *no* for every trigger above;
- changes a code folder without `Reviewed: <full SHA>` (an ancestor of head with no code change after it) and `Verdict: ready for PR` in the PR body.

- **Lane A, small change:** docs-only fixes (typos, links, stale text, clarifications that change no rule); test-only corrections that change no application behavior; small process-doc adjustments; small maintenance inside an approved and merged scope that the owner asked for. No design document: the PR body is the record and names the lane and why. Verification is proportionate: docs only, link check; test or code maintenance, focused tests then the verify command once before the PR. A change under the project's code folders needs one `/sdlc:review`.
- **Lane B, slice:** feature work, cross-feature changes, and **always** any API/contract change, database or migration, security or authentication, ownership or persistence semantics, concurrency/locking/versioning, architecture (new module, new dependency, new infrastructure) or new product behavior, however small. Follows the stages in §3.

Lane A calls capability skills directly (`/sdlc:implement`, `/sdlc:verify`, `/sdlc:review <branch> assess`, `/sdlc:ship <branch> pr` or `/sdlc:pr`). Outside the stages, when needed: `/sdlc:diagnose <symptom>` (hard bug, flaky test; diagnosing is not permission to fix), `/sdlc:handoff <next focus>` (switch sessions). `/sdlc:guide` answers "what next?".

## 2. Implementation scope

- **Default deny:** application code is written only for a slice whose `design.md` header records an **explicit owner approval** (with date), on the merged baseline. Read that header before touching code.
- Follow the approved scope in `design.md` §2. Do not introduce functionality from later slices or unrelated refactoring.
- A proposed or drafted document is not approval, and earlier implementation never implies approval.
- If approval, scope or requirements are unclear, stop before changing code and ask the owner.

## 3. Lane B stages

| # | Stage | Exit criteria | Human gate | Skill |
|---|---|---|---|---|
| 0 | Classify | Lane chosen before the first edit, with every trigger of §1 answered; lane A only when all are *no*. The PR body repeats the answers; CI (`check-lane.mjs`) rejects a lane A branch that changes a lane B path or lacks the declaration | **owner** confirms lane A that changes code folders | `/sdlc:guide` |
| 1a | Behavior | Only if behavior is new or changes. `spec.md` written or amended (keep IDs, never a second spec file); `Claims:` equals the catalog's `Covers:`; every catalog `Quality:` share is an `NFR-`; at least one `@acceptance` scenario; the Specification Set decides which of 1b–1d apply | **owner** approves `spec.md` | `/sdlc:spec <FEAT> behavior` (`/sdlc:grill` if vague) |
| 1b | API | Only if Required in `spec.md` §11. Contract changed at its source; `api.md` covers every `@api` AC; breaking changes approved or removed; contract validation ran | **owner** approves `api.md` + contract diff | `/sdlc:spec <FEAT> api` |
| 1c | Data | Only if Required. `data-impact.md` covers every `@data` AC; every stored-state rule and concurrent event has a mechanism; rollout and irreversible points stated | **owner** approves `data-impact.md` | `/sdlc:spec <FEAT> data` |
| 1d | UI | Only if Required. `ui.md` covers every `@ui` AC; every screen has a full state matrix; `ui-prototype/` shows every state and its README records each supported viewport viewed in a real browser | **owner** approves `ui.md` after opening the prototype | `/sdlc:spec <FEAT> ui` |
| 1e | Spec check | `check-spec.mjs --complete` passes; no Blocker in the cross-artifact check | — | `/sdlc:spec <FEAT> check` |
| 2 | Strategy | `design.md` in **Proposed** from the [design template](../skills/design/assets/design-template.md), including non-goals, acceptance criteria mapping, test budget with methods, and the exposure boundary (§13). System-wide change: ADR; cross-system contract: conventions. Slice-size check (§6): how many tickets | — | `/sdlc:plan <FEAT> strategy` (runs `design`; + `database`, `frontend-ui-design`) |
| 3 | Design review | Findings classified (§5) and folded into the design; round count in its header. Check testability of criteria, test budget, conflicts with spec/ADR (stop and report), data integrity, ownership, concurrency, failures, contracts, architecture, scope creep. Aim for **two rounds**; a third is a signal to discuss splitting or missing requirements with the owner | — | `/sdlc:plan <FEAT> review` (runs `code-review`) |
| 4 | Approval | Only an explicit owner statement. Record date, D-list and chosen options in the design header; this is the only place design approval is recorded. The design is frozen. Tickets (one or more) are approved next; every build takes a ticket | **owner** | gate of `/sdlc:plan <FEAT> review`, then `/sdlc:plan <FEAT> tickets`; `/sdlc:sign-off` if a choice needs framing |
| 5 | Spike (optional) | Only for a question that could change the design: question, method, evidence, result, consequence in design §9; the owner accepts consequences before code depends on them. Scripts only in the project's spike folder, never product behavior | **owner** if a decision changes | `/sdlc:verify`, `/sdlc:diagnose` |
| 6 | Implementation + TDD | The spec set, design and tickets are merged ([Git Publication](git-publication.md)). Per ticket: reuse inventory, test plan and the ticket's tasks (`FEAT-NNN-TNN-KNN`, in `tickets.md`) presented before the first production edit; tasks done one by one in design §11 order, inside §2, test-first; each finished task `IN-REVIEW`, no task `TODO` before review; the ticket's *ready for PR* review sets its tasks `DONE`; `simplify` pass; self-check requirement matrix all Implemented with tests; focused tests green | owner confirms the plan | `/sdlc:build <ID> prepare` → `run` (runs `implement` with `clean-code`, `tdd`, `simplify`; UI: `frontend-ui-design`, `ui-styling`) |
| 7 | Verification | The verify command green once at a recorded HEAD (SHA, clean/dirty tree, result, duration, test counts) | — | `/sdlc:build <ID> check` (runs `verify`) |
| 8 | Review | Independent review against the approved **spec set** (spec.md, api.md + contract, data-impact.md, ui.md) and design: requirement matrix with code and test evidence for every AC/FR/BR in scope, layer conformance, then every review axis accounted for (security by `security-review` and UI by rendered `browser-check` evidence, both mandatory when their files change), then a second pass that tries to disprove the result. Findings classified and verified; Blockers fixed, each Should fix fixed or deferred by the owner; after the owner confirms the verdict, the **review record** is committed on the item's branch ([Work Items and Evidence](work-items-and-evidence.md)). Later commits get a **delta review** or an owner **waiver record** | **owner** confirms the verdict | `/sdlc:review <ID> assess` (runs `code-review`, `security-review`, `browser-check`) |
| 9 | PR | Branch, commit and PR per [Git Publication](git-publication.md). Documents named in design §12 updated when their owned content really changed, never to record progress; deferred and unverified items listed in the PR, issues opened when the owner authorizes; PR body per the project's PR template, linking the review record. Every claim has evidence; what did not run is written as not run | owner asks for the PR | `/sdlc:ship <ID> pr` (runs `pr`) |
| 10 | Merge and closure | Required checks green on the PR's current head ([Git Publication §4](git-publication.md#4-bind-review-and-ci-to-the-head)); a non-required red check only with an owner waiver ([Work Items and Evidence §3](work-items-and-evidence.md#3-overrides-waivers-and-cancellation)). The owner merges, or authorizes `/sdlc:ship <ID> merge` for that exact PR and head (`--match-head-commit`). No document is updated to record the merge; close or update related issues. When every slice of a feature is merged, `acceptance.md` is written from main and merged through its own PR (`docs/accept-FEAT-NNN`); the feature is accepted when that PR merges | **owner merges** or authorizes the exact head; **owner accepts** the feature | `/sdlc:ship <ID> merge`; `/sdlc:ship <FEAT> accept` |
| 11 | Release | The feature is accepted (Approved `acceptance.md` merged). The behavior is exposed through the mechanism in design §13, only for the target and revision the owner authorized, then observed on that target. Acceptance, merge, completion and exposure are reported separately | **owner** authorizes the exact target and revision | `/sdlc:ship <FEAT> release` |

## 4. Foundation stages (once per project; amended as needed)

| # | Stage | Exit criteria | Human gate | Skill |
|---|---|---|---|---|
| F0 | Setup | `sdlc.config.json` valid; instructions, CI gate and ignore rules in place; *SDLC Artifacts Gate* required on the default branch (read back); `check-setup.mjs --remote` passes | **owner** approves; **owner merges** `chore/setup` | `/sdlc:setup configure` → `verify` |
| F1 | Proposal | Problem with evidence; at least two options screened against hard constraints and compared; one chosen | **owner** chooses and approves | `/sdlc:product proposal` |
| F2 | PRD | Every goal has a metric with an owner-set target; every journey has requirements; every requirement has support; no open decision | **owner** | `/sdlc:product prd` |
| F3 | Catalog | Every REQ/UJ covered by an outcome-shaped feature with beneficiary, exclusions, demonstration and quality share; dependencies justified, acyclic; order set; the product PR (`docs/product`) merged before F4 | **owner** | `/sdlc:product catalog` |
| F4 | Domain | Language, areas, invariants with owners, scenario walks; Blueprint set decided | **owner** | `/sdlc:architect domain` |
| F5 | System | Every QR in a driver; every driver addressed (ADR or section) and verified (QS/FF) | **owner** (+ each ADR) | `/sdlc:architect system` |
| F6 | Stack | Every choice compared (≥ 2 candidates or reason), facts checked with source and date; version, pin and placement (development, CI, staging, production) for each | **owner** (+ ADRs) | `/sdlc:architect stack` |
| F7 | Data | Entities mapped, invariants enforced, indexes from access patterns, lifecycle stated | **owner** | `/sdlc:architect data` |
| F8 | UI | Direction chosen; tokens with contrast; component states; prototype checked in a browser at each viewport | **owner** reviews the rendered prototype | `/sdlc:architect ui` |
| F9 | Conventions | Every rule has scope and enforcement | **owner** | `/sdlc:architect conventions` |
| F10 | Tests | Risk → check catalogue with source, runs, tool and location per check; every QS/FF has a check; every PR or post-merge layer has a scaffold obligation with its test data and isolation; final blueprint check with no Blocker; the architecture PR (`docs/architecture`) merged before F11 | **owner** | `/sdlc:architect tests` |
| F11 | Runtime | Layout per building block; toolchain at the stack's versions; services start; setup/run/inner-loop/verify commands ran on a clean checkout | **owner** confirms | `/sdlc:scaffold runtime` |
| F12 | Test harness | Every scaffold obligation of the test strategy has a harness whose smoke test is discovered, fails on a deliberate assertion and passes when restored | **owner** confirms | `/sdlc:scaffold tests` |
| F13 | CI | Verify job and every PR-time `CHK-` run in CI; *SDLC Artifacts Gate* and the verify job are **required** on the default branch (read back); a deliberate failure turned the required check red and its restoration green on the draft PR; `environment.md` Approved | **owner** approves; **owner merges** the scaffold PR | `/sdlc:scaffold ci` |

Each phase is one branch and one PR: setup (F0) on `chore/setup`, which may change only setup files; product (F1–F3) on `docs/product`, merged before F4 (`check-baseline.mjs --product`); architecture (F4–F10) on `docs/architecture`, merged before F11 (`--blueprint`); scaffold (F11–F13) on `chore/scaffold`, merged before the first spec. F5, F7 and F8 run only when the Blueprint set marks them Required. Validator: `check-foundation.mjs .` before every foundation gate; `--complete` at F10. Changing an approved foundation document is an amendment at its owning stage; every document that cites a changed ID returns to Draft.

## 5. Finding classes

Used by every design review, code review and PR body. A project may rename them in its *Project settings*; the meaning stays.

| Class | Meaning | Before merge |
|---|---|---|
| **Blocker** | Wrong behavior, data loss or integrity risk, security/ownership hole, violated invariant, approved decision not implemented | Must be fixed |
| **Should fix** | Real defect or missing test with limited impact | Fixed, unless the owner accepts deferral; then it is Deferred |
| **Deferred** | Accepted as open work, with a reason | Listed in the review record and the PR with origin and reason; tracked as an issue when the owner authorizes |

Reviews do not report what CI checks deterministically (format, lint, types, generated-file drift…).

## 6. Slice size

One approved slice = one PR, unless the owner approves otherwise. These signs are reasons to **discuss with the owner** whether to split (they are not hard limits; file or line counts alone are not a reason): several features plus new infrastructure; independent domains without one shared gate behavior; more than two design review rounds; a spike result that changes the original decision; cross-feature fixes folded into a small slice; a scope that is hard to review in one pass. Every feature has `tickets.md`; splitting means more than one ticket (`/sdlc:plan <FEAT> tickets`).

## 7. Always-on rules

- **Inner loop:** after each step run only the affected tests (the inner-loop command in `docs/environment.md`), plus typecheck/lint when types or imports changed. Never the whole suite after a small change. One heavy run at a time per machine.
- **Final gate:** the verify command once when implementation is complete; again only if a later fix touched shared code (shared folders, contracts, migrations) or several modules. Review and PR reuse that evidence while HEAD is unchanged or only docs changed.
- **Local vs CI:** state what CI runs differently from a local machine. A local green is never reported as CI green; red CI is never called green, or "flaky" without a tracking issue. If a PR touches only paths CI ignores, say CI did not run.
- **Processes:** note the PID of every long-running process you start (dev servers, watchers, tests, background shells) and stop exactly those. Never kill by name or pattern without verifying the process is yours.
- **Evidence:** report only checks that actually ran and their real results.
- **Subagents** (`sdlc:repo_explorer`, `implementation_worker`, `test_engineer`, `code_reviewer`): use only when the work is large enough. Never let two agents edit the same file; the main agent keeps authority over git, PRs and deployment.
