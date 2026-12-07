# <Project name> — Agent Instructions

<!-- Copy this file to the project root, then replace every <...>. Delete unused sections and comments like this one.
     This file holds only working rules and pointers to canonical documents. Do not write project status or history here.
     How to write and maintain it: sdlc-kit plugins/sdlc/references/instructions-authoring.md.
     Sections 1-4, 11 and Language are project-owned. The region between the sdlc:begin and sdlc:end markers comes from
     the sdlc-kit template: when the kit is upgraded, merge changes into that region only. Keep section numbers stable. -->

## 1. Project rules

<What the project does for whom, in one or two sentences.> Preserve <what must never be traded away: user authority, data integrity, safety>.

## 2. Canonical documents

Every piece of information has exactly one owner. Others link to it, never restate it.

| Owner | Responsibility |
|---|---|
| `AGENTS.md` | Working rules, approval and scope boundaries, workflow, context loading |
| `docs/product/` | `proposal.md` (chosen direction, OPT-) and `PRD.md` (G-, UJ-, REQ-, QR-, CON-, SC-), written by `/sdlc:product` (§5.8) |
| `docs/features/catalog.md` | Feature list, coverage of REQ/UJ, dependencies and delivery order |
| `docs/architecture/` | `README.md` (Blueprint set), domain model (INV-), system design (DRV-, QS-, FF-), tech stack (STK-), database design, `decisions/ADR-NNN-*.md`, written by `/sdlc:architect` (§5.8) |
| `docs/conventions/` | Engineering rules (CV-) and the [test strategy](docs/conventions/test-strategy.md) (CHK-) |
| `docs/environment.md` | Verified commands, services, test harnesses, required CI checks and the enforcement proof, written by `/sdlc:scaffold` (§5.8) |
| `<docs/features>/FEAT-NNN-<slug>/` | The feature's specification set, written by `/sdlc:spec` (§5.7): `spec.md` (behavior, BR/FR/NFR/AC IDs, specification set), `api.md` (AC → operation coverage, errors, compatibility), `data-impact.md` (baseline, changes, invariants, rollout), `ui.md` (screens, state matrix, AC → screen coverage); `design.md` (slice design; its header holds the owner approval; §2 is the scope boundary); and the **evidence records** (§7): `reviews/<ITEM>-<sha7>.md` written by `/sdlc:review`, `acceptance.md` written by `/sdlc:ship accept` |
| `<docs/contracts>/` | The editable API contract (`<openapi.yaml>`) and its `README.md` (layout, validate/lint commands). Generated files are not edited by hand |
| `docs/ui/` | Global UI rules (`README.md`), `tokens.css` and the browser-checked `prototype/`. Features link to it and never redefine it |
| Code and tests | Implemented and verified behavior. Existing code never implies approval |
| PRs, commits, issues | Progress, history, deviations, verification and CI evidence, owner waivers of red CI; open defects and deferred findings are **issues**. The PR links the review record instead of restating it |

**Authority when sources disagree:** <owner-signed spec> > <rest of the spec> > <ADR> > <conventions> > <target schema> > <prototype>. When sources conflict, **stop and report**, naming both; never invent a resolution, never rewrite a requirement to match code. If agent memory disagrees with the repository documents, the documents win.

## 3. Implementation scope

- **Default deny:** application code (`<code folders>`) is written only for a slice whose `design.md` header records an **explicit owner approval** (with date). Read that header before touching code.
- Follow the approved scope in §2 of `design.md`.
- A proposed or drafted document is not approval, and earlier implementation never implies approval.
- Do not introduce functionality from later slices or unrelated refactoring.
- If approval, scope or requirements are unclear, stop before changing code and ask the owner.

## 4. Mandatory invariants

- <Accepted engineering principles and ADRs.>
- <Business invariants, e.g. public identifiers, ownership, no inferred data.>
- Secrets live only in `.env` (gitignored) and never appear in code, commits, logs, chat or command lines.
- Tests live in `<test folders>`, not mixed into source.

<!-- sdlc:begin -->

## 5. Development workflow

Skills of the `sdlc` plugin (submodule `<path>`) say *how* to do a step; this section says *when* and *what must exist at the end*. Environment setup: `<command>`.

### 5.1 Stage 0: classify

A project without an approved PRD, catalog, blueprint and environment starts with the foundation phase (§5.8) before any lane B work.

Pick a lane first. If unsure, lane B.

- **Lane A, small change:** docs-only fixes (typos, links, stale text, clarifications that change no rule); test-only corrections that change no application behavior; small process-doc adjustments; small maintenance inside an approved and merged scope that the owner asked for. No design document: the PR body is the record and names the lane and why. Verification is proportionate: docs only, link check; test or code maintenance, focused tests then `<verify command>` once before the PR. A change under `<code folders>` needs one `/sdlc:review`.
- **Lane B, slice:** feature work, cross-feature changes, and **always** any API/contract change, database or migration, security or authentication, ownership or persistence semantics, concurrency/locking/versioning, architecture (new module, new dependency, new infrastructure) or new product behavior, however small. Follows stages 1–10.

### 5.2 Stages

| # | Stage | Exit criteria | Human gate | Skill |
|---|---|---|---|---|
| 0 | Classify | Lane stated | — | — |
| 1a | Behavior | Only if behavior is new or changes. `spec.md` written or amended per §5.7 (keep IDs, never a second spec file); Specification Set decides which of 1b–1d apply | **owner** approves `spec.md` | `/sdlc:spec <FEAT> behavior` (`/sdlc:grill` if vague) |
| 1b | API | Only if Required in `spec.md` §11. Contract changed at its source; `api.md` covers every `@api` AC; breaking changes approved or removed; contract validation ran | **owner** approves `api.md` + contract diff | `/sdlc:spec <FEAT> api` |
| 1c | Data | Only if Required. `data-impact.md` covers every `@data` AC; every stored-state rule and concurrent event has a mechanism; rollout and irreversible points stated | **owner** approves `data-impact.md` | `/sdlc:spec <FEAT> data` |
| 1d | UI | Only if Required. `ui.md` covers every `@ui` AC; every screen has a full state matrix | **owner** approves `ui.md` | `/sdlc:spec <FEAT> ui` |
| 1e | Spec check | `check-spec.mjs --complete` passes; no Blocker in the cross-artifact check | — | `/sdlc:spec <FEAT> check` |
| 2 | Design | `design.md` in **Proposed** with the [layout](#54-designmd-layout), including non-goals, acceptance criteria mapping and test budget. System-wide change: ADR; cross-system contract: conventions. Run the slice-size check (§5.5) | — | `/sdlc:plan <FEAT> design` (runs `design`; + `database`, `frontend-ui-design`) |
| 3 | Design review | Findings classified (§5.3) and folded into the design; round count in its header. Check testability of criteria, test budget, conflicts with spec/ADR (stop and report), data integrity, ownership, concurrency, failures, contracts, architecture, scope creep. Aim for **two rounds**; a third is a signal to discuss splitting or missing requirements with the owner | — | `/sdlc:plan <FEAT> review` (runs `code-review`) |
| 4 | Approval | Only an explicit owner statement. Record date, D-list and chosen options in the design header; this is the only place design approval is recorded. The design is frozen | **owner** | gate of `/sdlc:plan <FEAT> review`; `/sdlc:sign-off` if a choice needs framing |
| 5 | Spike (optional) | Only for a question that could change the design: question, method, evidence, result, consequence in design §9; the owner accepts consequences before code depends on them. Scripts only in `<scripts/spikes>`, never product behavior | **owner** if a decision changes | `/sdlc:verify`, `/sdlc:diagnose` |
| 6 | Implementation + TDD | Reuse inventory and test plan presented before the first production edit; design §11 done in order, inside §2, test-first; `simplify` pass; self-check requirement matrix all Implemented with tests; focused tests green | owner confirms the plan | `/sdlc:build <ID> prepare` → `run` (runs `implement` with `clean-code`, `tdd`, `simplify`; UI: `frontend-ui-design`, `ui-styling`) |
| 7 | Verification | `<verify command>` green once at a recorded HEAD (SHA, clean/dirty tree, result, duration, test counts) | — | `/sdlc:build <ID> check` (runs `verify`) |
| 8 | Review | Independent read-only review against the approved **spec set** (spec.md, api.md + contract, data-impact.md, ui.md) and design: requirement matrix with code and test evidence for every AC/FR/BR in scope, layer conformance, then correctness, data integrity, ownership, authorization, security, contracts, concurrency, recovery, architecture, test gaps and redundant tests, scope deviations. Findings classified; Blockers fixed; after the owner confirms the verdict, the **review record** `reviews/<ID>-<sha7>.md` is committed on the item's branch. Later commits (including a merge of the base) get a **delta review** (`/sdlc:review <ID> assess` again on `<reviewed-sha>..HEAD`) or an owner **waiver record** (unreviewed range + residual risk). CI fails a PR whose branch names an item without a bound *ready for PR* record | **owner** confirms the verdict | `/sdlc:review <ID> assess` (runs `code-review`) |
| 9 | PR | Branch named `<type>/<ITEM-ID>-<slug>`. Documents named in design §12 updated when their owned content really changed, never to record progress; deferred and unverified items listed in the PR, issues opened when the owner authorizes; PR body per the [template](.github/pull_request_template.md), linking the review record. Every claim has evidence; what did not run is written as not run | owner asks for the PR | `/sdlc:ship <ID> pr` (runs `pr`) |
| 10 | Merge and closure | CI green on the PR's last commit, **or** an owner waiver in the PR naming the failing check and test, run ID, reason, tracking issue and accepted risk. The owner merges. No document is updated to record the merge; close or update related issues. When every slice of a feature is merged, `acceptance.md` is written from main and merged through its own PR (`docs/accept-FEAT-NNN`); the feature is accepted when that PR merges | **owner merges**; **owner accepts** the feature | `/sdlc:ship <FEAT> accept` |

Lane A calls capability skills directly (`/sdlc:implement`, `/sdlc:verify`, `/sdlc:ship <branch> pr` or `/sdlc:pr`). `/sdlc:guide` answers "what next?" from the documents' status lines. Outside the table, when needed: `/sdlc:diagnose <symptom>` (hard bug, flaky test; diagnosing is not permission to fix), `/sdlc:plan <FEAT> tickets` (split work; publish to a tracker only when the owner agrees), `/sdlc:handoff <next focus>` (switch sessions).

### 5.3 Finding classes

Used by every design review, code review and PR body.

| Class | Meaning | Before merge |
|---|---|---|
| **Blocker** | Wrong behavior, data loss or integrity risk, security/ownership hole, violated invariant, approved decision not implemented | Must be fixed |
| **Should fix** | Real defect or missing test with limited impact | Fixed, unless the owner accepts deferral in the PR; then it is Deferred |
| **Deferred** | Accepted as open work, with a reason | Listed in the PR with origin and reason; tracked as an issue when the owner authorizes (never in a document) |

Reviews do not report what CI checks deterministically (format, lint, types, generated-file drift…).

### 5.4 `design.md` layout

Header: slice name, state (**Proposed**, or **APPROVED <date>** with the chosen D items), design review round count.

| § | Content |
|---|---|
| 1 | Objective, gate behavior |
| 2 | Scope, **non-goals**, requirement mapping (IDs), dependencies, affected modules — **the implementation boundary** |
| 3 | Decisions for the owner (D-list: recommendation and the cost of saying no) |
| 4 | Data, invariants, ownership, concurrency, migration: link `data-impact.md`, add only implementation choices it leaves open |
| 5 | Contract changes: link `api.md` and the contract operations; never restate them |
| 6 | States, failures, recovery, security responses |
| 7 | Backend structure |
| 8 | Frontend structure: components and state ownership that realise `ui.md` |
| 9 | Spike questions (or "none") |
| 10 | Test strategy mapped to criterion IDs and the **test budget** |
| 11 | Order of work |
| 12 | Documents to update with the PR |

Write "None" in a section that does not apply instead of removing it, so section numbers stay stable. After approval the design is **frozen**: only link/typo fixes, or what the owner explicitly asks for (marked "Changed after approval <date> (owner)"). Choices the design did not cover and deviations go in the PR.

### 5.5 Slice size

One approved slice = one PR, unless the owner approves otherwise. These signs are reasons to **discuss with the owner** whether to split (they are not hard limits; file or line counts alone are not a reason): several features plus new infrastructure; independent domains without one shared gate behavior; more than two design review rounds; a spike result that changes the original decision; cross-feature fixes folded into a small slice; a scope that is hard to review in one pass.

### 5.6 Always-on rules

- **Inner loop:** after each step run only the affected tests (`<command for one file/project>`), plus typecheck/lint when types or imports changed. Never the whole suite after a small change. One heavy run at a time per machine.
- **Final gate:** `<verify command>` once when implementation is complete; again only if a later fix touched shared code (`<shared folders, contracts, migrations>`) or several modules. Review and PR reuse that evidence while HEAD is unchanged or only docs changed.
- **Local vs CI:** state what CI runs differently from a local machine. A local green is never reported as CI green; red CI is never called green, or "flaky" without a tracking issue. If a PR touches only paths CI ignores, say CI did not run.
- **Processes:** note the PID of every long-running process you start (dev servers, watchers, tests, background shells) and stop exactly those. Never kill by name or pattern without verifying the process is yours.
- Report only checks that actually ran and their real results.
- **Merged baseline:** an approved document counts for a later phase only once merged. Branches: `docs/foundation`, `chore/scaffold`, `docs/FEAT-NNN-<slug>` (spec set, design, tickets), `<type>/<ITEM-ID>-<slug>` (build to PR), `docs/accept-FEAT-NNN`. Scaffold, spec and build entry checks run `check-baseline.mjs`; a failed fetch is *blocked*, never a fallback to local files.

### 5.7 Specification phase (stages 1a–1e)

The `spec` skill and its shared references own the procedure (`<path>/plugins/sdlc/skills/spec/`, `<path>/plugins/sdlc/references/`). This project adds:

- **Order:** behavior → api → data → ui → check. One step per invocation. A later step never edits an approved earlier artifact; changes go back to the owning step as an amendment and every downstream artifact that cites a changed ID returns to Draft.
- **IDs:** `FEAT-NNN` per feature folder; `BR-`, `FR-`, `NFR-`, `AC-` per feature; `OD-NN` per artifact. Never reused or renumbered; withdrawn items are marked, not deleted.
- **Layer tags:** each AC carries `@api`, `@data`, `@ui` as applicable. They decide which of 1b–1d are Required and what each must cover.
- **Approval:** only in each artifact's `Status:` line as `Approved YYYY-MM-DD (<owner>)`, after the owner says so. Spec approval does not authorize code, migrations, commits or PRs.
- **Validator:** `node <path>/plugins/sdlc/scripts/check-spec.mjs <docs/features>` before every spec gate; `--complete` at 1e. CI runs `check-artifacts.mjs` (both validators, every feature) as the required check **SDLC Artifacts Gate** (`.github/workflows/sdlc-artifacts.yml`); a red gate is a red CI under stage 10.
- **UI prototype:** <required for new screens | only when the owner asks>.

### 5.8 Foundation phase (once per project; amended as needed)

| # | Stage | Exit criteria | Human gate | Skill |
|---|---|---|---|---|
| F1 | Proposal | Problem with evidence; at least two options screened against hard constraints and compared; one chosen | **owner** chooses and approves | `/sdlc:product proposal` |
| F2 | PRD | Every goal has a metric with an owner-set target; every journey has requirements; every requirement has support; no open decision | **owner** | `/sdlc:product prd` |
| F3 | Catalog | Every REQ/UJ covered by an outcome-shaped feature; dependencies justified, acyclic; order set | **owner** | `/sdlc:product catalog` |
| F4 | Domain | Language, areas, invariants with owners, scenario walks; Blueprint set decided | **owner** | `/sdlc:architect domain` |
| F5 | System | Every QR in a driver; every driver addressed (ADR or section) and verified (QS/FF) | **owner** (+ each ADR) | `/sdlc:architect system` |
| F6 | Stack | Every choice compared (≥ 2 candidates or reason), facts checked with source and date | **owner** (+ ADRs) | `/sdlc:architect stack` |
| F7 | Data | Entities mapped, invariants enforced, indexes from access patterns, lifecycle stated | **owner** | `/sdlc:architect data` |
| F8 | UI | Direction chosen; tokens with contrast; component states; prototype checked in a browser at each viewport | **owner** reviews the rendered prototype | `/sdlc:architect ui` |
| F9 | Conventions | Every rule has scope and enforcement | **owner** | `/sdlc:architect conventions` |
| F10 | Tests | Risk → check catalogue; every QS/FF has a check; final blueprint check with no Blocker | **owner** | `/sdlc:architect tests` |

| F11 | Runtime | Layout per building block; toolchain at the stack's versions; services start; setup/run/inner-loop/verify commands ran on a clean checkout | **owner** confirms | `/sdlc:scaffold runtime` |
| F12 | Test harness | Every scaffold obligation of the test strategy has a harness whose smoke test is discovered, fails on a deliberate assertion and passes when restored | **owner** confirms | `/sdlc:scaffold tests` |
| F13 | CI | Verify job and every PR-time `CHK-` run in CI; *SDLC Artifacts Gate* and the verify job are **required** on the default branch (read back); a deliberate failure turned the required check red and its restoration green on the draft PR; `environment.md` Approved | **owner** approves; **owner merges** the scaffold PR | `/sdlc:scaffold ci` |

F5, F7 and F8 run only when the Blueprint set marks them Required. Validator: `node <path>/plugins/sdlc/scripts/check-foundation.mjs .` before every foundation gate; `--complete` at F10. F11–F13 work on one branch, `chore/scaffold`, and one PR; lane B build work starts only after it is merged. Changing an approved foundation document is an amendment at its owning stage; every document that cites a changed ID returns to Draft.

## 6. Tests

The test policy is in the [test strategy](docs/conventions/test-strategy.md). In short: search existing tests, fixtures and helpers first; prefer an extra assertion or a table row in an existing test; a new test needs an incremental benefit (critical behavior, integrity, ownership, security, contract, concurrency, a real regression); cover a behavior at the lowest layer that observes it; TDD does not mean a new test per requirement or step; never weaken a gate or move a critical test to nightly for speed.

## 7. Documentation rules

Documents hold **durable knowledge only**: intent and approved requirements, intended behavior and acceptance criteria, durable design and decisions, architecture, shared contracts, and these working rules.

1. **No status or progress in documents** (unless the owner explicitly asks): progress, completion reports, remaining work, Done/Blocked, bugs, technical debt, results of individual test/CI/performance runs, commit/PR/merge history, session notes. The exceptions are the owner's approval line in a design header, the `Status:` line of each specification artifact, each ticket's State in `tickets.md` (checked against evidence by `check-status.mjs`), and the evidence records below.
2. **Report, don't persist.** Defects, verification outcomes and unfinished work go in the response and the PR. Long-term tracking is an issue, only when authorized, never mirrored in a document.
   **Evidence records** are the one narrow exception: a review record (`reviews/<ITEM>-<sha7>.md`) and the feature's `acceptance.md`. Each records the outcome of a gate the owner confirmed, is bound to a full commit SHA, and is never edited afterwards (a later review is a new file). They are not progress notes: nothing is written into them while work is under way.
3. **Change a document only when its owned content changes:** an approved requirement changes; documented behavior or a contract was wrong and the correction is authorized; an architectural decision changes; or a durable clarification is needed for future work. A defect does not by itself change a requirement.
4. **<Documents only the owner edits>:** agents read and cite them; propose any inconsistency in the response.
5. **One owner per fact.** Find the owner and extend it; link instead of restating.
6. **No journals or trackers.** No progress logs, status dashboards, deferred-finding registers, or new files just because something needs reporting. Evidence records (rule 2) are one file per confirmed gate, not a register.
7. **Open owner questions** live in the document they would change (e.g. an undecided D item in design §3), or in the response when no document owns them.
8. **Be concise.** A proposal never counts as approval.

## 8. Context loading

Load only what the task needs; expand when the last column holds.

| Task | Read | Inspect | Normally skip | Expand when |
|---|---|---|---|---|
| Foundation: product | Everything the owner supplied; earlier approved product documents | Existing product docs and README | Code | A direction or target is undecided: `/sdlc:grill` |
| Foundation: architect | `PRD.md`, `catalog.md`, every approved earlier blueprint document and ADR | Existing toolchain and code, as *observed* | Feature specs | A product gap: stop, amend via `/sdlc:product` |
| Spec: behavior | Product requirements claimed; glossary; §4 invariants; adjacent features' `spec.md` §4–§6 | Current code path only to record observed behavior | Contracts, schema, UI | A term or lifecycle is unclear: domain model or `/sdlc:grill` |
| Spec: api / data / ui | Approved upstream artifacts of the feature; `<docs/contracts>/README.md` / schema source / `<docs/ui>/README.md` | Existing operations, schema and screens the feature touches | Unrelated features | An upstream artifact is wrong: stop, amend the owning step |
| Bug fix, flaky test | The failing test; the related `design.md` §4, §6; conventions; the issue | Failing code path, log or trace | Product documents, other features | The fix changes behavior, a contract or the schema (then lane B) |
| UI change | <UI design document>; frontend conventions; `design.md` §6, §8 | Feature folder, tests, locales | Backend conventions | New screen or flow: read `spec.md` |
| Backend change | Backend conventions; `design.md` §4–§7; invariants | Module, contracts, migrations, tests | UI documents | Data semantics change: ADRs and target schema |
| Design or design review | `spec.md`; invariants; ADRs; cited earlier designs; §5 | Code of the modules touched | Unrelated features | Sources conflict: stop and report |
| Slice implementation | Approved `design.md` §1–§12; conventions; §5 | Code and tests named in §7, §8, §10 | Other features | The design has a gap or contradiction: ask the owner |
| Writing or changing tests | Test strategy; test conventions | Existing tests (grep criterion ID, error code), helpers, fixtures | Other features' designs | New file, helper or E2E step: justify it against the test budget |
| PR preparation | `design.md` §1, §2, §12; §5.2 stages 8–10; PR template | `git diff <base>...HEAD`, verify evidence, review output | Product documents | — |

## 9. Permission boundaries

- Do not commit, push, create PRs, merge, deploy or modify databases that hold data without explicit owner authorization. Implementation approval is not deployment approval.
- Ask before running migrations or seeds on a database with data, using external services, or doing anything destructive.
- No production deployment before <deployment conditions> are met.
- Merging is the owner's. Agents never merge.

## 10. Task completion

At the end of each phase report: implemented scope and changed areas; verification results and outstanding issues; **exactly one** next `/sdlc:<skill> <scope>` command. Do not run it automatically.

**Subagents** (`sdlc:repo_explorer`, `implementation_worker`, `test_engineer`, `code_reviewer`): use only when the work is large enough. Never let two agents edit the same file; the main agent keeps authority over git, PRs and deployment.

Progress and outcomes are reported in the response and the PR, never written into documents (§7).

<!-- sdlc:end -->

## 11. Instruction scopes

<!-- List each real scoped AGENTS.md (template: sdlc-kit templates/AGENTS.scoped.md) with its responsibility. Write "None" if the project has none. A scoped file may narrow these rules, never relax them. -->

- `<apps/api>/` — <responsibility> — [AGENTS.md](<apps/api/AGENTS.md>)

## Language

- Documents, specs, PR descriptions: <language>.
- Code, comments, commits (`type(scope): description`): <language>.
