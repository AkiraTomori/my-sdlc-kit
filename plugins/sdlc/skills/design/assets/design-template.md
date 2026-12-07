<!--
Template for docs/features/FEAT-NNN-<slug>/design.md. Written by /sdlc:plan <FEAT> design, reviewed and approved by
/sdlc:plan <FEAT> review. Keep every section number: write "None" in a section that does not apply, so other documents
can cite §2, §10, §11, §12. Link the spec set; never restate it. Remove these comments.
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

<Each behavior → criterion IDs, test layer, existing test to extend or "new"; the test budget per test-strategy.md.>

## 11. Order of work

## 12. Documents to update with the PR
