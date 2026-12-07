# Step: catalog

**Produces:** `docs/features/catalog.md` from [catalog-template.md](../assets/catalog-template.md).
**Owns:** the list of features (`FEAT-NNN`), each with its outcome, priority, dependencies, the `REQ-`/`UJ-` it covers and any quality contribution; the delivery order.
**Does not own:** feature behavior (each feature's `spec.md`), tickets, estimates or architecture.

## 1. Entry check

- [ ] `docs/product/PRD.md` is **Approved**.
- [ ] If `catalog.md` is **Approved**, this run is an amendment. Never renumber; new outcomes get new IDs; removing a feature that has a `spec.md` needs the owner's explicit decision and is marked `Withdrawn`.

## 2. Read set

**Must read**
- `PRD.md`: §5 journeys, §6 scope, §7 requirements, §8 quality requirements, §11 success metrics.
- Existing `docs/features/FEAT-*` folders, if any: their IDs are already allocated.

## 3. Applicability

Always applies.

## 4. Procedure

1. **Candidate outcomes.** Walk each in-scope journey and requirement and write candidate features as **outcomes a user, operator or consuming system can observe and demonstrate**, never as layers ("backend", "database", "UI") or components.
2. **Apply the feature test.** A feature has: one clear beneficiary; a bounded outcome with stated exclusions; a scenario that demonstrates it end to end through the product's real entry point; and it can ship and be verified on its own once its dependencies are done. Merge fragments that have no value alone; split candidates that hold two independent outcomes.
3. **Allocate IDs.** Next number after the highest ever used (including withdrawn and existing folders). Slug in kebab-case; the feature folder will be `docs/features/FEAT-NNN-<slug>/`.
4. **Coverage.** Every in-scope `REQ-` and `UJ-` is covered by at least one feature. When several features share one requirement, state each feature's part. A `QR-` stays in the PRD until architecture assigns checks; record a feature's concrete contribution under `Quality:` (`QR-NN: contribution`), or `none`. Each `QR-` named there must become an `NFR-` in the feature's `spec.md` §7, and each `Covers:` ID must be claimed by its `spec.md`: what the catalog promises is what the spec owes.
5. **Dependencies.** Add `FEAT-A depends on FEAT-B` only when A cannot be verified or safely released without a usable outcome of B, and write what A needs. Priority, preferred order or shared infrastructure are not dependencies. No self-edges, no cycles.
6. **Priority.** Use the project's priority scale; if none exists, propose `P1` (needed for the first release goal), `P2`, `P3` and get it approved in the same gate. Justify each feature's priority by the goals and metrics it moves.
7. **Order.** Sort so that every dependency comes before its dependents; among features whose dependencies are placed, take the highest priority first, ties by lower ID. Write the features in that order.

## 5. Self-check

- [ ] Every feature has `Outcome:`, `Beneficiary:`, `Excludes:`, `Demonstration:` (one end-to-end scenario through the real entry point; it becomes the feature's `@acceptance` scenarios in `spec.md`), `Covers:`, `Quality:` (`none` or the `QR-` IDs it contributes to), `Depends on:` and `Priority:`. The validator requires them once the catalog is Approved.
- [ ] Every in-scope `REQ-` and `UJ-` is covered; every `Covers:` ID exists in the PRD.
- [ ] Every dependency exists, has a reason, and the graph has no cycle.
- [ ] Order respects dependencies and priority.
- [ ] No ID is reused or renumbered.
- [ ] `check-foundation.mjs` passes, or its absence is reported.

## 6. Gate

Present the catalog with: the coverage matrix (REQ/UJ → features), the dependency graph (a Mermaid diagram helps), the priority rationale and the order. On approval, set `Status: Approved YYYY-MM-DD (<owner>)`.

**Next:** `/sdlc:architect domain`.
