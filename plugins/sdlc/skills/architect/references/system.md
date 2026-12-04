# Step: system

**Produces:** `docs/architecture/system-design.md` from [system-design-template.md](../assets/system-design-template.md), plus one ADR per significant decision ([ADR Guide](adr-guide.md)).
**Owns:** architectural drivers (`DRV-`), context and boundaries, building blocks, runtime and deployment views, crosscutting concepts, quality scenarios (`QS-`), fitness functions (`FF-`), risks.
**Does not own:** specific products, libraries and versions (`stack`), schemas (`data`), feature behavior.

## 1. Entry check

- [ ] `domain-model.md` and `docs/architecture/README.md` are **Approved**.
- [ ] The Blueprint set marks `system` *Required*. Otherwise report the basis and give `Next`.

## 2. Read set

**Must read**
- `PRD.md` §7–§9 and §13 (requirements, quality requirements, constraints, dependencies) and §11 (metrics that imply load or availability).
- `catalog.md` (which features drive which capabilities).
- `domain-model.md` (areas, invariants, cross-area rules).
- [ADR Guide](adr-guide.md).

**Read when**
- The product integrates an external system → its interface documentation, version pinned.
- Existing code or infrastructure exists → its actual structure, recorded as *observed*.

## 3. Applicability

As recorded in the Blueprint set.

## 4. Procedure

1. **Drivers (§1).** Derive `DRV-NN` entries from the PRD: every `QR-`, every technical `CON-`, and every `REQ-`/`UJ-` with architectural weight (integrations, real-time, offline, multi-tenancy, heavy data). Each driver cites its `Source:` IDs and gets a priority (High / Medium / Low) agreed with the owner. **Every `QR-` must be cited by a driver** or listed in §1.2 with why it has no architectural impact.
2. **Context (§2).** Users, external systems and the trust boundaries between them, as a C4 context diagram (Mermaid is fine).
3. **Strategy (§3).** For each High driver, the approach that answers it. For each consequential choice (style: modular monolith or services; sync or async integration; where each invariant from the domain is enforced; auth model; tenancy; deployment model), compare at least two options and record an ADR. Reuse approved ADRs.
4. **Building blocks (§4).** Containers (deployable/runnable units) and, where useful, their main components, each with responsibility, owned data and public interface. Map domain areas to blocks. State dependency rules between blocks.
5. **Runtime (§5).** Walk the critical journeys and the most likely failures (dependency down, duplicate request, concurrent update, partial failure) through the blocks.
6. **Deployment (§6).** Environments, where each container runs, how it is configured and released, at the level needed to reason about the drivers. No provisioning.
7. **Crosscutting (§7).** Errors, logging and tracing, security (authn, authz, secrets), configuration, i18n, time zones, IDs: one decision each, linked to an ADR when significant.
8. **Quality scenarios and fitness functions (§8).** Turn each High `QR-` driver into a `QS-` with stimulus, environment, response and measure; add an `FF-` for properties that must be protected continuously. Every `DRV-` names what verifies it (`QS-`, `FF-` or a review rule).
9. **Risks (§9).** Risks and known debt with impact and mitigation.

## 5. Self-check

- [ ] Every `QR-` in the PRD appears in this document (as a driver source or in §1.2 with reason).
- [ ] Every `DRV-` cites existing PRD IDs, is addressed by a section or an ADR, and is verified by a `QS-`, `FF-` or review rule.
- [ ] Every ADR has at least two options and cites drivers.
- [ ] Every cross-area invariant from the domain has an enforcement decision.
- [ ] Every container has responsibility, owned data and interface; dependency rules are stated.
- [ ] Failure scenarios are walked, not only success paths.
- [ ] No product or version is chosen here unless it is a constraint; those are for `stack`.
- [ ] `check-foundation.mjs` passes, or its absence is reported.

## 6. Gate

Present the drivers table, the diagrams, the ADRs and the quality scenarios. Ask the owner to approve the system design and each ADR. On approval, set each `Status: Approved YYYY-MM-DD (<owner>)`.

**Next:** `stack`.
