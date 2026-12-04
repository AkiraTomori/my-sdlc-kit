# ADR Guide

An Architecture Decision Record captures one significant decision, the options weighed, and why one won, so that later readers can tell whether its reasons still hold. Template: [adr-template.md](../assets/adr-template.md).

## 1. When a decision deserves an ADR

Write one when **any** holds:

- It is expensive to reverse (data store, language/runtime, framework, hosting model, auth approach, sync vs async integration, monolith vs services).
- It affects several features or modules.
- It trades one quality requirement against another (`QR-` vs `QR-`, or `QR-` vs `CON-`).
- Reasonable engineers would choose differently.
- It deviates from an existing convention or an earlier ADR.

Do **not** write one for choices a convention or the framework already decides, for reversible library picks inside one module, or for feature-level design (that is `design.md`).

## 2. Rules

1. **One decision per ADR.** File `docs/architecture/decisions/ADR-NNN-<slug>.md`, IDs never reused.
2. **Drivers first.** List the `DRV-`, `QR-`, `CON-` IDs it answers. A decision without a driver is not architecture.
3. **At least two real options**, including the status quo when one exists. Each option gets pros and cons against the drivers, not general opinions.
4. **Decision with consequences.** What becomes easier, what becomes harder, what is now constrained, and what would make us revisit (a measurable trigger).
5. **Confirmation.** How we will know the decision is being followed and still holds: a fitness function (`FF-`), a check, a review rule.
6. **Status:** `Draft`, then `Approved YYYY-MM-DD (<owner>)`. An approved ADR is never edited in substance; a new ADR supersedes it and the old one gets `> **Superseded by:** ADR-NNN`.

## 3. Quality scenarios and fitness functions

Quality requirements become testable through **quality scenarios** (`QS-NN`) in `system-design.md`:

| Part | Example |
|---|---|
| Source and stimulus | 200 members submit search queries |
| Environment | normal weekday load, warm cache |
| Response | results returned |
| Measure | p95 ≤ 1 s over 15 minutes |

A **fitness function** (`FF-NN`) is an automated or periodic check that protects an architectural property: a dependency rule enforced by a lint, a p95 latency budget in a load test, a bundle-size limit, a migration-reversibility check. Each records: what it measures, threshold, when it runs (PR, nightly, release) and which `DRV-`/`QS-` it protects. The test strategy carries them into concrete checks.
