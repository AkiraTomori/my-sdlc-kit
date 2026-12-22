<!--
Template for docs/features/FEAT-NNN-<slug>/design.md. Written by /sdlc:plan <FEAT> strategy, reviewed and approved by
/sdlc:plan <FEAT> review. Keep every section number: write "None" in a section that does not apply, so other documents
can cite §2, §10, §11, §12, §14. Link the spec set; never restate it. Remove these comments.
After approval the design is frozen: only link/typo fixes, or what the owner explicitly asks for (marked
"Changed after approval <date> (owner)"). Choices the design did not cover and deviations go in the PR.
-->
# Design: FEAT-NNN <slice name>

**Proposed** · design review round 0
<!-- After approval: **APPROVED YYYY-MM-DD** (<owner>) · chosen: D1 <option>, D2 <option> · design review round N -->

## 1. Objective

<What the slice achieves and the gate behavior that proves it.>

## 2. Scope

<The implementation boundary: in scope, **non-goals**, requirement mapping (AC/FR/BR IDs), dependencies, affected modules.>

## 3. Decisions for the owner

<D-list: each decision with a recommendation and the cost of saying no.>

## 4. Data

<Data, invariants, ownership, concurrency, migration: link data-impact.md; add only implementation choices it leaves open.>

## 5. Contract changes

<Link api.md and the contract operations; never restate them.>

## 6. States, failures and recovery

<States, failures, recovery, security responses.>

## 7. Backend structure

## 8. Frontend structure

<Components and state ownership that realise ui.md.>

## 9. Spike questions

None.

## 10. Test strategy and budget

<!-- One row per behavior worth a test, within the test budget of test-strategy.md. Method: test-first (default),
test-after or manual; any other than test-first states the reason the owner approves with this design, and a manual
row also names "verifier: <person>" and the procedure. The validator (check-status.mjs) checks the Method column. -->

| Behavior | IDs | Layer | Test (extend / new) | Method | Why not test-first |
|---|---|---|---|---|---|
| <behavior in domain words> | <AC-NNN, FR-NNN> | <unit / API / E2E…> | <extend `file` "test" / new `file`> | test-first | — |
| <visual check of the email template> | <AC-NNN> | manual | — | manual | <no reliable automated oracle>; verifier: <person>; procedure: <steps and expected result> |

## 11. Order of work

## 12. Documents to update with the PR

## 13. Exposure boundary

<!-- How merged but unaccepted behavior stays away from real users and resources until /sdlc:ship <FEAT> release:
the mechanism (feature flag <name>, default off; build not released; infrastructure not applied) and who can turn
it on. Or "None needed:" with the reason the slice is safe to expose the moment it merges. -->

<mechanism, default state, how it is turned on for which target>

## 14. Existing code

<!-- Decided before approval, because the design is frozen afterwards. One row per capability the slice needs that the
codebase might already have. Decision: reuse (as is), extend, or new. reuse/extend name the code in backticks; new says
what was searched and why the closest existing code does not fit. A row that follows an existing example without using it
names the example under Existing code. "None: <reason>" when there is nothing to build on, e.g. the first slice.
The validator (check-status.mjs) checks the table. -->

| Need | Decision | Existing code | Why |
|---|---|---|---|
| <capability in domain words> | <reuse / extend / new> | `<path>` `<symbol>` | <how it fits, or what was searched and why it does not> |
