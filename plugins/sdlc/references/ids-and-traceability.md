# IDs and Traceability

Stable IDs let a test, a contract, a migration or a review finding point at the exact obligation it serves. The validator (`scripts/check-spec.mjs`) enforces the rules marked **[checked]**.

## 1. ID formats

| ID | Scope | Format | Defined in | Example |
|---|---|---|---|---|
| Product requirement | project | `REQ-NNN` | product document (PRD), when the project has one | `REQ-014` |
| User journey | project | `J-NN` | product document | `J-03` |
| Feature | project | `FEAT-NNN` | feature folder name and `spec.md` title | `FEAT-003` |
| Business rule | feature | `BR-NNN` | `spec.md` §4 | `BR-002` |
| Functional requirement | feature | `FR-NNN` | `spec.md` §5 | `FR-007` |
| Quality requirement | feature | `NFR-NNN` | `spec.md` §7 | `NFR-001` |
| Acceptance criterion | feature | `AC-NNN` | `spec.md` §9, as a Gherkin tag | `@AC-012` |
| Open decision | artifact | `OD-NN` | the artifact's *Open Decisions* section | `OD-03` |
| Design decision | slice | `D-NN` | `design.md` §3 | `D-02` |

- Numbers are zero-padded to the width shown and grow past it when needed (`AC-999`, then `AC-1000`).
- Allocate the next number after the highest one ever used in that scope, including withdrawn IDs. **[checked: duplicates]**
- **Never reuse or renumber** an ID. A removed obligation is marked `Withdrawn YYYY-MM-DD: <reason>` and keeps its ID.
- Inside a feature, refer to an ID bare (`AC-012`). From another feature or a project document, qualify it: `FEAT-003/AC-012`.

## 2. Feature folders

A feature lives in `docs/features/FEAT-NNN-<kebab-slug>/` (the project's `AGENTS.md` may set another root; the `FEAT-NNN-` prefix is fixed). To allocate a new feature ID, list the existing folders (and the feature catalog, if the project has one) and take the next number.

## 3. The traceability chain

```
REQ / J  ──►  FR / BR / NFR  ──►  AC  ──►  contract operation / data change / UI screen  ──►  test
(product)        (spec.md)       (spec.md)        (api.md / data-impact.md / ui.md)          (code)
```

Each link is recorded by the artifact on its **right**, citing IDs on its left:

| Link | Recorded where | Rule |
|---|---|---|
| REQ/J → FR, BR | the `Source:` note under each FR and BR | Every FR and BR names its source. When the project has a PRD, every REQ the feature claims appears in at least one source. **[checked: FR has Source]** |
| FR, BR → AC | the Gherkin tags of each scenario (`@AC-004 @FR-002`) | Every FR is covered by at least one AC. Every AC cites at least one FR or BR. **[checked]** |
| AC → layer | layer tags on the scenario: `@api`, `@data`, `@ui` | Set in the behavior step. They declare which downstream artifacts must cover the AC. |
| AC → API | Coverage table in `api.md` | Every AC tagged `@api` appears there with at least one operation. **[checked]** |
| AC → data | Coverage table in `data-impact.md` | Every AC tagged `@data` appears there. **[checked]** |
| AC → UI | Coverage table in `ui.md` | Every AC tagged `@ui` appears there with a screen and state. **[checked]** |
| AC → test | test names or tags in code, cited in `design.md` §10 | Implementation work, not part of the spec phase. |

Every ID cited in a coverage table must exist in `spec.md`. **[checked]**

## 4. Anchors and links

- Write IDs exactly as shown so search finds them (`AC-012`, not `AC12` or `ac-12`).
- Link between documents with relative paths. Link a contract operation by its `operationId`, not a line number.
- Do not copy another artifact's text to make a reference self-explanatory; link it and add one line on why it matters here.
