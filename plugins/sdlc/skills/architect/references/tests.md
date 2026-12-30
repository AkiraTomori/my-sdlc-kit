# Step: tests

**Produces:** `docs/conventions/test-strategy.md`, starting from the template `<plugin>/templates/test-strategy.md` (copy it into the project if it is not there yet) and filling its §8 *Risk and check catalogue*. Then the **final blueprint check**.
**Owns:** which risks are tested, at which layer, with which tools, where tests live, when each check runs (local, PR, nightly, release), which `QS-`/`FF-` become which checks (`CHK-NNN`), and what scaffold must set up.
**Does not own:** individual feature test cases (each feature's design), harness code or CI files (scaffold).

## 1. Entry check

- [ ] Every Required earlier architect step is **Approved**, including `conventions`.

## 2. Read set

**Must read**
- `PRD.md` §5 journeys, §7–§8 requirements; `catalog.md`.
- `system-design.md` §8 quality scenarios and fitness functions; the ADRs.
- `tech-stack.md` (test tooling candidates), `database-design.md`, `docs/ui/README.md` when they exist.
- The project's test-strategy template.

**Read when**
- A risk needs case-design help → [tdd](../../tdd/SKILL.md) references.

## 3. Applicability

Always applies.

## 4. Procedure

1. **Risks.** List what would hurt most if it broke: critical journeys, data integrity, authorization, contracts between units, concurrency, each High driver. Tie each to its source (`UJ-`, `REQ-`, `INV-`, `DRV-`).
2. **Checks (§8).** For each risk, one or more `CHK-NNN`: layer (unit, integration, contract, component, E2E, performance, accessibility, manual), the boundary exercised, the pass criterion, when it runs (`local`, `PR`, `post-merge`, `nightly`, `release`, `manual`), the tool, and the **Location** where its tests live (or, for a manual check, the procedure and its verifier role). Every `QS-` and `FF-` from the system design maps to a check. Real integration is required where units hand off; mocks and schema validation are labelled as such.
3. **Tools.** Choose test tooling compatible with the stack; compare when the choice is open; ADR when significant.
4. **Scaffold obligations.** What scaffold must set up for each layer that has a check running on PR or post-merge, and the proof it must show: a test is discovered, an intentional assertion failure fails the run, restoring it passes.
5. **Test data and isolation.** For each obligation layer: fixtures and data, which dependencies are real and which are substituted (and what a substitute cannot prove), and how runs are isolated and reset. Scaffold builds exactly this; a layer without it is a scaffold decision made by guesswork.
6. **Final blueprint check.** Read every foundation document and ADR together:
   - every `QR-` → `DRV-` → ADR or section → `QS-`/`FF-` → `CHK-`;
   - every catalog feature sits in a domain area and a building block;
   - terms match the glossary everywhere;
   - no approved document contradicts another;
   - every document is Approved, in order.
   Run `check-foundation.mjs --complete`. Classify problems as Blocker / Should fix / Deferred. A Blocker is fixed on `docs/architecture` before the gate, named as an amendment when it changes an approved document.

## 5. Self-check

- [ ] Every risk has a source ID and at least one check.
- [ ] Every `QS-` and `FF-` maps to a `CHK-`.
- [ ] Every check states layer, boundary, pass criterion, trigger, tool and location; manual checks name a verifier role.
- [ ] Every layer that runs on PR or post-merge has a scaffold obligation, and every obligation has a *Test data and isolation* row.
- [ ] Scaffold obligations are listed with the proof each must show.
- [ ] The final blueprint check ran; no Blocker remains.

## 6. Gate

Present the test strategy, the risk-to-check table and the final blueprint check result. On approval, set `Status: Approved YYYY-MM-DD (<owner>)`.

**Next:** `/sdlc:scaffold runtime`. The scaffold obligations above are what its `tests` step must prove.
