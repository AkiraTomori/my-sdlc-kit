# IDs and Traceability

Stable IDs let a test, a contract, a migration or a review finding point at the exact obligation it serves. The validators enforce the rules marked **[checked]**: `scripts/check-foundation.mjs` for product and architecture documents, `scripts/check-spec.mjs` for feature specifications, `scripts/check-evidence.mjs` for review and acceptance records, `scripts/check-status.mjs` for tickets and their states. `scripts/check-baseline.mjs` runs them on the merged default branch for entry checks. A finding is an error for the step that writes the document, which fixes it before its gate; in entry checks and in `check-artifacts.mjs` it is a warning; CI only reports it.

## 1. ID formats

| ID | Scope | Format | Defined in | Example |
|---|---|---|---|---|
| Product option | project | `OPT-NN` | `docs/product/proposal.md` | `OPT-02` |
| Goal | project | `G-NN` | `PRD.md` §3 | `G-01` |
| User journey | project | `UJ-NN` | `PRD.md` §5 | `UJ-03` |
| Product requirement | project | `REQ-NNN` | `PRD.md` §7 | `REQ-014` |
| Quality requirement | project | `QR-NN` | `PRD.md` §8 | `QR-02` |
| Constraint | project | `CON-NN` | `PRD.md` §9 | `CON-01` |
| Success metric | project | `SC-NN` | `PRD.md` §11 | `SC-01` |
| Assumption | document | `A-NN` | `proposal.md` §6, `PRD.md` §12 | `A-03` |
| Dependency | project | `DEP-NN` | `PRD.md` §13 | `DEP-01` |
| Feature | project | `FEAT-NNN` | `docs/features/catalog.md`, then the feature folder and `spec.md` title | `FEAT-003` |
| Invariant | project | `INV-NN` | `domain-model.md` §5 | `INV-04` |
| Architectural driver | project | `DRV-NN` | `system-design.md` §1 | `DRV-02` |
| Quality scenario | project | `QS-NN` | `system-design.md` §8 | `QS-01` |
| Fitness function | project | `FF-NN` | `system-design.md` §8 | `FF-01` |
| Decision record | project | `ADR-NNN` | `docs/architecture/decisions/ADR-NNN-<slug>.md` | `ADR-005` |
| Stack choice | project | `STK-NN` | `tech-stack.md` §2 | `STK-03` |
| Convention rule | project | `CV-<AREA>-NN` | `docs/conventions/<concern>.md` | `CV-BE-02` |
| Test check | project | `CHK-NNN` | `test-strategy.md` §8 | `CHK-012` |
| Business rule | feature | `BR-NNN` | `spec.md` §4 | `BR-002` |
| Functional requirement | feature | `FR-NNN` | `spec.md` §5 | `FR-007` |
| Quality requirement | feature | `NFR-NNN` | `spec.md` §7 | `NFR-001` |
| Acceptance criterion | feature | `AC-NNN` | `spec.md` §9, as a Gherkin tag | `@AC-012` |
| Open decision | artifact | `OD-NN` | the artifact's *Open Decisions* section | `OD-03` |
| Ticket | feature | `FEAT-NNN-TNN` | `tickets.md` in the feature folder (or the owner's tracker) | `FEAT-003-T02` |
| Task | ticket | `FEAT-NNN-TNN-KNN` | the ticket's `#### Tasks` table in `tickets.md`, written by `build prepare` | `FEAT-003-T02-K01` |
| Design decision | slice | `D-NN` | `design.md` §3 | `D-02` |

Product-level `REQ-`/`QR-` and feature-level `FR-`/`NFR-` are different IDs on purpose: a feature requirement cites the product requirement it serves in its `Source:`.

- Numbers are zero-padded to the width shown and grow past it when needed (`AC-999`, then `AC-1000`).
- Allocate the next number after the highest one ever used in that scope, including withdrawn IDs. **[checked: duplicates]**
- **Never reuse or renumber** an ID. A removed obligation is marked `Withdrawn YYYY-MM-DD: <reason>` and keeps its ID.
- Inside a feature, refer to an ID bare (`AC-012`). From another feature or a project document, qualify it: `FEAT-003/AC-012`.

## 2. Feature folders

A feature lives in `docs/features/FEAT-NNN-<kebab-slug>/` (the project's `AGENTS.md` may set another root; the `FEAT-NNN-` prefix is fixed). To allocate a new feature ID, list the existing folders (and the feature catalog, if the project has one) and take the next number.

## 3. The traceability chain

Product and architecture (once per project, amended as needed):

```
OPT (chosen) ──► G ◄── SC          QR / CON ──► DRV ──► ADR / section ──► QS / FF ──► CHK
                 ▲                                         │
                 UJ ◄── REQ ──► FEAT (catalog)             └──► STK (stack choices)
```

Per feature:

```
REQ / UJ  ──►  FR / BR / NFR  ──►  AC  ──►  contract operation / data change / UI screen  ──►  test
(PRD)            (spec.md)       (spec.md)        (api.md / data-impact.md / ui.md)          (code)
```

Each link is recorded by the artifact on its **right**, citing IDs on its left:

| Link | Recorded where | Rule |
|---|---|---|
| UJ → G | `Supports:` under each journey | Every journey supports an existing goal. **[checked]** |
| G → SC | `Measures:` under each metric | Every goal has at least one metric. **[checked]** |
| REQ, QR → UJ, G, CON | `Supports:` under each requirement | Every requirement cites existing IDs; every journey is covered by a REQ. **[checked]** |
| REQ, UJ → FEAT | `Covers:` in the catalog | Every REQ and UJ is covered by a feature; dependencies exist and form no cycle. **[checked]** |
| QR, CON → DRV | `Source:` under each driver | Every QR appears in the system design (as a driver source or with a reason). **[checked]** |
| DRV → ADR, QS, FF | `Addressed by:`, `Verified by:` | Cited ADRs exist; ADRs list at least two options. **[checked]** |
| STK | `Candidates:` | At least two candidates or `Only:` with a reason. **[checked]** |
| CHK → harness, CI job | `docs/environment.md` §4 *Checks*, §5 *Runs* | Every scaffold obligation has a harness with a proof; every `CHK-` that runs on PR is run by a harness or a CI job; the enforcement proof shows a failed and a passed run. **[checked]** (errors once Approved) |
| REQ/UJ → FR, BR | the `Source:` note under each FR and BR, and `Claims:` in `spec.md` | Every FR and BR names its source. Every claimed REQ/UJ exists in the PRD. **[checked]** |
| FR, BR → AC | the Gherkin tags of each scenario (`@AC-004 @FR-002`) | Every FR is covered by at least one AC. Every AC cites at least one FR or BR. **[checked]** |
| AC → layer | layer tags on the scenario: `@api`, `@data`, `@ui` | Set in the behavior step. They declare which downstream artifacts must cover the AC. |
| AC → API | Coverage table in `api.md` | Every AC tagged `@api` appears there with at least one operation. **[checked]** |
| AC → data | Coverage table in `data-impact.md` | Every AC tagged `@data` appears there. **[checked]** |
| AC → UI | Coverage table in `ui.md` | Every AC tagged `@ui` appears there with a screen and state. **[checked]** |
| AC → test | test names or tags in code, cited in `design.md` §10 | Implementation work, not part of the spec phase. |
| AC → ticket | ACs column of `tickets.md` | Every active AC in exactly one ticket that is not CANCELLED; dependencies exist, no self-dependency, no cycle; each State matches its evidence ([Work Items and Evidence §1](work-items-and-evidence.md#1-work-item-state)). **[checked]** by `check-status.mjs` |
| AC/FR/BR → code, test (reviewed) | requirement matrix of `reviews/<ITEM>-<sha7>.md` | Every ID cited exists in `spec.md`; a full feature review lists every active AC; *ready for PR* has no Missing/Incorrect row and no Blocker. On a PR, the item's latest review is bound to the head. **[checked]** |
| AC → merged PR, test (accepted) | acceptance matrix of `acceptance.md` | Every active AC appears once with a merged change, code and test; Approved needs every result *passed*, no gap, an Approved spec and a *ready for PR* review. **[checked]** |

Every ID cited in a coverage table must exist in `spec.md`. **[checked]**

## 4. Anchors and links

- Write IDs exactly as shown so search finds them (`AC-012`, not `AC12` or `ac-12`).
- Link between documents with relative paths. Link a contract operation by its `operationId`, not a line number.
- Do not copy another artifact's text to make a reference self-explanatory; link it and add one line on why it matters here.
