# Step: prd

**Produces:** `docs/product/PRD.md` from [prd-template.md](../assets/prd-template.md).
**Owns:** goals (`G-`), users, journeys (`UJ-`), scope, functional requirements (`REQ-`), quality requirements (`QR-`), constraints (`CON-`), data overview, success metrics (`SC-`), assumptions (`A-`), dependencies (`DEP-`), glossary.
**Does not own:** the choice of direction (proposal), feature boundaries (catalog), architecture, APIs, schemas or screens.

## 1. Entry check

- [ ] `docs/product/proposal.md` is **Approved** and names a chosen option.
- [ ] If `PRD.md` is **Approved**, this run is an amendment. Keep every ID; for changed `REQ-`/`UJ-`, list the catalog entries and feature specs that cite them; the owner decides which to amend.

## 2. Read set

**Must read**
- `proposal.md`: the chosen option, §2 target users and success, §3 hard constraints, §6 assumptions, §8 consequences.
- [Requirement Writing](requirement-writing.md).
- The project's `AGENTS.md`.

**Read when**
- The owner supplied research, notes or an earlier PRD → those.
- A term is used in two senses → [domain-modeling](../../domain-modeling/SKILL.md) for that term only.

## 3. Applicability

Always applies.

## 4. Procedure

1. **Carry the decision forward.** §1 summarises the chosen direction and links the proposal. Hard constraints from the proposal become `CON-` entries with their authority. Proposal assumptions that remain become `A-` entries (keep their meaning; IDs restart in this document).
2. **Goals (§3).** Each `G-` is an outcome for a user or the business, not a feature. Three to six goals is usual.
3. **Users (§4) and journeys (§5).** Each `UJ-` names its actor, the goals it supports, trigger, main flow, success outcome, and the failure or recovery that matters. Cover every primary user.
4. **Scope (§6).** In scope and out of scope, each out-of-scope item with where it goes (later release, never).
5. **Requirements (§7–§8).** Write `REQ-` and `QR-` entries following [Requirement Writing](requirement-writing.md): one obligation each, MUST/SHOULD/MAY, observable, with `Supports:` and a verification basis. Quality requirements carry unit, population, conditions and measurement window.
6. **Data overview (§10).** Business concepts, their relationships, sensitivity, retention and ownership, at the level the product needs. No tables or fields.
7. **Success metrics (§11).** Each `SC-` measures one or more goals with baseline (or a collection plan), target, population, method and window. Targets are decided by the owner; a promise to decide later is an open decision, which blocks approval.
8. **Assumptions and dependencies (§12–§13).** Each with impact if false (or unavailable), owner and validation or readiness plan.
9. **Elicit, don't invent.** Missing targets, priorities or rules are questions to the owner, asked in rounds with a recommended answer each. With three or more connected decisions, run a [grill](../../grill/SKILL.md) round.

## 5. Self-check

- [ ] Every goal has at least one `SC-` that measures it.
- [ ] Every `UJ-` supports at least one existing goal and is covered by at least one `REQ-`.
- [ ] Every `REQ-` and `QR-` has `Supports:` citing existing IDs and a verification basis.
- [ ] Every `SC-` has baseline (or collection plan), target, population, method and window.
- [ ] Every `CON-` names its authority; every `A-` has impact, owner and validation plan.
- [ ] No vague qualifier ("fast", "easy", "robust", "etc.") stands in for a criterion.
- [ ] No technology is chosen except in a `CON-` with authority.
- [ ] No placeholder, open question or undecided target remains.
- [ ] `check-foundation.mjs` passes, or its absence is reported.

## 6. Gate

Present the PRD with a coverage summary: goals → metrics, journeys → requirements, and every requirement → its support. Call out every assumption and every target the owner set. On approval, set `Status: Approved YYYY-MM-DD (<owner>)`.

**Next:** `/sdlc:product catalog`.
