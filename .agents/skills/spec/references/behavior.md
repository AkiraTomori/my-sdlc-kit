# Step: behavior

**Produces:** `docs/features/FEAT-NNN-<slug>/spec.md` from [spec-template.md](../assets/spec-template.md).
**Owns:** what the feature does, as seen from outside: actors, rules, requirements, state transitions, quality requirements, acceptance criteria, and which later steps apply.
**Does not own:** endpoint shapes, payloads, tables, migrations, screens or components. Those belong to later steps and are only *named* here.

## 1. Entry check

- [ ] The invocation names a feature in the approved catalog (`docs/features/catalog.md`), or an existing `FEAT-NNN` folder. `new: <title>` is allowed only when the project has no catalog; with a catalog, a new feature is added through `/sdlc:product catalog` first.
- [ ] When the project has architecture documents, the blueprint is **Approved and merged** and the scaffold PR (`docs/environment.md`) is **merged**: `check-baseline.mjs <project-root>` exits 0 ([Git Publication §1](../../../references/git-publication.md#1-branches-and-the-merged-baseline)); exit 3 makes this step *blocked*. Work on the branch `docs/FEAT-NNN-<slug>`. For `new:`, allocate the next ID ([IDs §2](../../../references/ids-and-traceability.md#2-feature-folders)) and choose a short kebab-case slug.
- [ ] Every feature this one depends on (`Depends on:` in the catalog) has an **Approved** `spec.md`. If a dependency is not approved, stop: the step is blocked by it.
- [ ] If `spec.md` already exists and is **Approved**, this run is an amendment. Follow [Workflow Control §7](../../../references/workflow-control.md#7-amending-an-approved-artifact) and keep every existing ID.

## 2. Read set

**Must read**
- Project `AGENTS.md` (*Project records*, *Invariants*) and the scoped `AGENTS.md` of folders the feature will touch.
- The product requirements the feature claims (`REQ-`, `UJ-` in the PRD) and the feature's entry in `docs/features/catalog.md` when a PRD exists.
- `docs/architecture/domain-model.md` (language, invariants), when the project has one.
- [Acceptance Criteria guide](acceptance-criteria.md).

**Read when**
- An adjacent feature shares an entity, rule or screen → its `spec.md` §4–§6 only.
- The feature changes existing behavior → the code path and tests that implement it today. Record what you see as *observed behavior*; it is not a requirement until the owner confirms it.
- A term, invariant or lifecycle is unclear → [domain-modeling](../../domain-modeling/SKILL.md).

## 3. Applicability

Always applies.

## 4. Procedure

1. **Frame.** Write §1 Context in at most five sentences: who has which problem, what changes for them, and what stays the same. Set `Claims:` to exactly the feature's `Covers:` in the catalog, no more and no fewer. A requirement this feature should not own, or one it needs and the catalog does not give it, is a catalog amendment (`/sdlc:product catalog`) before this spec goes on.
2. **List the unknowns.** Before drafting rules, list every question the spec depends on and sort each into *fact* (look it up now) or *decision* (owner). With three or more connected decisions, run a grill round ([grill](../../grill/SKILL.md)): ask the whole frontier at once, each question numbered with a recommended answer. Write any decision still open into §10 as `OD-NN`.
3. **Bound the scope (§2).** In scope and out of scope, each as a list. Every *out of scope* item says where that need goes instead (later feature, another feature, never), so reviewers can reject scope creep by pointing at it.
4. **Actors and flow (§3).** Name each actor with what it is allowed to do and see. Write preconditions and the main flow as numbered *actor action → observable response* steps. Alternate and failure paths are not prose here: they become rules, transitions and scenarios.
5. **Business rules (§4).** One policy per `BR-NNN`, written as a rule of the domain (not of the UI or the database), with its source.
6. **Functional requirements (§5).** One obligation per `FR-NNN` using MUST / MUST NOT / MAY, with subject, condition and observable result, and a `Source:` (a `REQ-`, a `BR-`, a confirmed decision or an external contract). Split any FR that contains two outcomes.
7. **State transitions (§6).** If any entity has a lifecycle, fill the transition table: every row has from-state, event, guard, outcome and observable effect. State what happens to unlisted combinations, duplicate events and concurrent events. If nothing has a lifecycle, write `None` with the reason.
8. **Quality requirements (§7).** Only feature-specific, measurable ones (latency at a stated load, limits, retention, privacy, accessibility level), each with how it will be assessed. Every `QR-` in the feature's catalog `Quality:` becomes at least one `NFR-` with `Source:` that `QR-` and this feature's share of the target. Other inherited project-wide targets are linked, not copied.
9. **Constraints (§8).** Imposed restrictions only (law, an external provider, an approved ADR), each with its source. Internal design preferences do not go here.
10. **Acceptance criteria (§9).** Write Gherkin scenarios following the [Acceptance Criteria guide](acceptance-criteria.md): the happy path, every BR, every rejected transition, every permission denial, and the boundaries of every limit. Tag each scenario with its `@AC-NNN`, the `@FR-`/`@BR-` IDs it proves, and its layer tags.
11. **Acceptance scenarios.** Tag `@acceptance` on the one to three scenarios that turn the catalog's `Demonstration:` into Gherkin: end to end, through the real entry point, with no step that a mock could satisfy. They are what `/sdlc:ship <FEAT> accept` runs on the integrated main branch.
12. **Layer tags.** Tag an AC:
    - `@api` when its outcome is observed through, or depends on, a call across a consumer-visible interface (HTTP, RPC, event, webhook, CLI, package API);
    - `@data` when its outcome depends on persisted state being created, changed, read in a new way or protected by an invariant the store enforces;
    - `@ui` when the actor performs it or sees its result in a user interface.
    An AC may carry several layer tags, or none (pure domain rule checked in unit tests).
13. **Specification Set (§11).** For each of `api`, `data`, `ui`, record *Required* or *Not applicable* with a one-line basis. Required exactly when at least one AC carries that layer tag. The basis cites the tags ("AC-003, AC-005 are @api") or the reason none exist.
14. **Self-check and validate** (below), then present the gate.

## 5. Self-check

- [ ] `Claims:` equals the catalog's `Covers:` for this feature.
- [ ] Every `QR-` in the catalog's `Quality:` for this feature has an `NFR-` with that `Source:`.
- [ ] Every FR has exactly one obligation and a `Source:`.
- [ ] Every FR and BR is cited by at least one AC; every AC cites at least one FR or BR.
- [ ] Every BR has at least one scenario that shows it *rejecting* something, where rejection is possible.
- [ ] Every permission boundary in §3 has a denial scenario.
- [ ] Every limit has scenarios at the limit and just past it.
- [ ] Every rejected transition in §6 has a scenario that also states what did **not** change.
- [ ] No AC mentions an endpoint path, status code, table, column, component or CSS class.
- [ ] Every *Out of scope* item says where the need goes.
- [ ] At least one scenario is tagged `@acceptance` and follows the catalog's `Demonstration:` end to end.
- [ ] §11 agrees with the layer tags.
- [ ] No blocking `OD` remains open.
- [ ] `check-spec.mjs` passes for this folder and `check-foundation.mjs` reports nothing for this spec, or their absence is reported.

## 6. Gate

Use the [gate format](../../../references/workflow-control.md#4-gate-format). Under **Coverage**, show a compact matrix: each FR/BR → its ACs, and each AC → its layer tags. Ask the owner to approve `spec.md` and the Specification Set together. On approval, set `Status: Approved YYYY-MM-DD (<owner>)` and `Basis:` to the value `check-foundation.mjs` reports for this spec (a fingerprint of the catalog entry and the PRD entries it claims). When that upstream changes later, the validator warns; the owner decides whether the spec is amended here or only its `Basis:` is updated.

**Next:** the first step marked *Required* in §11 (`api`, then `data`, then `ui`), or `check` if none is required.
