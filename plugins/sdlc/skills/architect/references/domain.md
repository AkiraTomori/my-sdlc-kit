# Step: domain

**Produces:** `docs/architecture/domain-model.md` from [domain-model-template.md](../assets/domain-model-template.md), and `docs/architecture/README.md` from [architecture-readme-template.md](../assets/architecture-readme-template.md) (the blueprint index and the **Blueprint set**).
**Owns:** the business language, areas and their boundaries, entities and lifecycles, invariants (`INV-NN`) and who owns each fact; which later architect steps apply.
**Does not own:** services, transports, storage, frameworks.

## 1. Entry check

- [ ] `docs/product/PRD.md` and `docs/features/catalog.md` are **Approved and merged**: `check-baseline.mjs --product <project-root>` exits 0 ([Git Publication §1](../../../references/git-publication.md#1-branches-and-the-merged-baseline)); exit 3 makes this step *blocked*. Architecture work happens on `docs/architecture`, branched from the refreshed default branch.

## 2. Read set

**Must read**
- `PRD.md`: §4 users, §5 journeys, §7 requirements, §9 constraints, §10 data overview, §14 glossary.
- `catalog.md`: every feature's outcome and coverage.
- [domain-modeling](../../domain-modeling/SKILL.md).

**Read when**
- The repository already has code → its models and naming, recorded as *observed*.

## 3. Applicability

Always applies.

## 4. Procedure

1. **Language (§2).** Build the glossary from the PRD and the owner's words. One meaning per term, rejected synonyms listed. Propose corrections to the PRD glossary as an amendment if the PRD uses a term inconsistently.
2. **Areas (§3).** Group capabilities by business responsibility and language. A single area is fine for a small product; split only where a term changes meaning or a different owner decides the rules. Map which features fall in which area.
3. **Entities and lifecycles (§4).** For each entity with identity: its states, events, guards and final states. Values without identity are listed briefly.
4. **Invariants (§5).** Each `INV-NN` is a rule that must hold at all times, with the entity or area that owns it and the `REQ-`/`CON-` it comes from. Rules spanning areas are flagged: they need a process or a consistency decision in `system`.
5. **Fact ownership (§6).** For each important fact, the single area that may change it; others read it.
6. **Walk scenarios (§7).** Walk at least one success, one alternative and one refusal journey from the PRD through the model. Record each walk and whether the model answered every question. A question the model cannot answer is a gap to fix now.
7. **Blueprint set (README §2).** Decide which of `system`, `data`, `ui` apply, with a basis each:
   - `system` applies to any backend or fullstack product, or one with several runtimes, external integrations or operational concerns; for a frontend-only product, client design is recorded in `stack` instead.
   - `data` applies when the product owns persistent data (including client-side storage that outlives a session).
   - `ui` applies when the product owns a user interface.

## 5. Self-check

- [ ] Every term used by the PRD and catalog has one definition here.
- [ ] Every feature in the catalog is placed in an area.
- [ ] Every lifecycle has final states and behavior for invalid events.
- [ ] Every `INV-` has one owner and a source ID that exists.
- [ ] Scenario walks are recorded, and none left an unanswered question.
- [ ] The Blueprint set has a basis for every row.
- [ ] No technology appears.
- [ ] `check-foundation.mjs` passes, or its absence is reported.

## 6. Gate

Present the model, the scenario walks and the Blueprint set together. On approval, set `Status: Approved YYYY-MM-DD (<owner>)` in both files.

**Next:** `system` if Required, else `stack`.
