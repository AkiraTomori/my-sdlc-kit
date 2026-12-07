# Step: stack

**Produces:** `docs/architecture/tech-stack.md` from [tech-stack-template.md](../assets/tech-stack-template.md), plus ADRs for choices that meet the [ADR Guide](adr-guide.md) bar.
**Owns:** the concrete technologies per release unit and concern (`STK-NN`): language and runtime, frameworks, data stores, messaging, auth provider, hosting target, build and test tooling; their versions and support windows; and, for a frontend-only product, the client design.
**Does not own:** the architecture style (system), schemas (data), coding rules (conventions).

## 1. Entry check

- [ ] `domain-model.md` is **Approved**, and `system-design.md` is **Approved** if `system` is Required.

## 2. Read set

**Must read**
- `system-design.md`: drivers, building blocks, crosscutting decisions and ADRs (or, if system is not applicable, `PRD.md` §8–§9 directly).
- `PRD.md` §9 constraints (mandated technologies, budget, team, hosting).
- The project's `AGENTS.md` (team skills, existing toolchain).

**Read when**
- The repository already has a toolchain → its manifests and lockfiles.

## 3. Applicability

Always applies.

## 4. Procedure

1. **Release units (§1).** List the units that build and release separately and the role each plays (API, web client, worker…), from the building blocks.
2. **Concerns (§2).** For each unit, list the concerns that need a choice. Include a data store, queue or cache **only** when a driver or building block requires it.
3. **Frontend-only products.** Before choosing tools, record client design in §3: rendering and routing model, state ownership, client storage, browser security, integration with providers.
4. **Screen (per `STK-`).** List the candidates (at least two when two exist). Check each against every hard constraint (`CON-`, mandated versions, licence, budget, hosting): *meets*, *fails* or *unverified* with evidence. A failing candidate is eliminated with the reason. Resolve *unverified* items that could change the choice before the gate.
5. **Compare.** Agree the criteria with the owner (driver fit, team capability, ecosystem and support window, operational burden, cost, portability). Rate **Strong / Adequate / Weak / Unknown** with a reason per cell. Group interdependent choices (language + runtime + framework) and compare them as bundles.
6. **Verify facts.** Current stable version, end of support, licence and any limit that matters, looked up with the date checked and a source; or marked *unverified*.
7. **Version, pin and placement.** For each `STK-`: the exact `Version:` or approved range; `Pinned by:` (the lockfile, `engines`, tool-versions file or image tag and digest that scaffold will create and that keeps every machine on it); `Runs on:` for development, CI, staging and production, with provider, plan or region when they change behavior, and for a managed service who upgrades it and how. A choice whose hosting limits break an earlier assumption returns to step 4.
8. **Decide.** The owner chooses. Record `Choice:`, `Candidates:`, the deciding reasons, and `Revisit when:` (a measurable trigger). Write an ADR when the choice meets the bar.
9. **Compatibility (§4).** The supported runtime and browser matrix, how versions are pinned, and how the stack will be shown to work (carried to scaffold, not done here).

## 5. Self-check

- [ ] Every `STK-` lists at least two candidates, or states why only one survives.
- [ ] Every candidate is screened against every hard constraint.
- [ ] Ratings have reasons; facts have sources and dates or are marked unverified.
- [ ] Every `STK-` has `Version:`, `Pinned by:` and `Runs on:`; nothing scaffold must install is left to "latest".
- [ ] Every component traces to a driver or building block; nothing is added "just in case".
- [ ] Every High driver from system design is served by some choice.
- [ ] `check-foundation.mjs` passes, or its absence is reported.

## 6. Gate

Present the stack table, the comparison for each open choice and the ADRs. On approval, set each `Status: Approved YYYY-MM-DD (<owner>)`.

**Next:** `data` if Required, else `ui` if Required, else `conventions`.
