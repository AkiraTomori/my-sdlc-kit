---
name: data-impact
description: Assess how a feature or change affects persistent data against a pinned schema baseline, covering access patterns, invariants and their enforcement, concurrency, existing rows, rollout order, irreversible steps and verification obligations; use when a change reads, writes, migrates or protects stored data.
argument-hint: "[change-or-feature]"
---

# Data Impact

**Invocation scope:** $ARGUMENTS. If absent, use the change named by the calling step or task; ask when the boundary is unclear.

Design a data model from scratch with [database](../database/SKILL.md). Use this skill when something **already exists** and a change must be measured against it.

## Method

1. **Pin the baseline.** Record the commit, schema sources (ORM schema, DDL) and latest migration. Separate what the repository says from what an environment actually holds. Never assume a migration has been applied anywhere.
2. **Trace access.** From each behavior that depends on stored data, list entity, operation, key/filter/order, volume and frequency. Unknown volume that would change the design is an owner question, not a guess.
3. **Classify each change** with [change-classification.md](references/change-classification.md), giving before → after.
4. **Place invariants.** For each rule that depends on stored state, choose where it is enforced: constraint, unique index, transaction isolation, lock, conditional write or application check. Prefer the lowest level that can guarantee it under concurrency; state why.
5. **Handle concurrency.** For each duplicate or competing action the behavior allows, name the mechanism that produces the specified outcome (unique constraint, conditional update with row count, `SELECT … FOR UPDATE`, version column).
6. **Plan existing data and rollout** with [migration-safety.md](references/migration-safety.md): affected rows, treatment, order relative to code, irreversible points and recovery.
7. **Lifecycle and privacy.** Retention, deletion or anonymisation, personal-data fields, audit.
8. **Parallel work.** Other changes to the same structures and the order they must land.
9. **Verification obligations.** Clean initialisation; upgrade from a representative prior state with data; each constraint and concurrency mechanism.

## Checklist

- [ ] Baseline commit and schema sources recorded.
- [ ] Every change classified, with before → after.
- [ ] Every stored-state rule has an enforcement level and a reason.
- [ ] Every allowed duplicate or concurrent action has a named mechanism.
- [ ] Existing rows: count or estimate, treatment, rollout order, irreversible points, recovery.
- [ ] Indexes justified by an access pattern; no index without a query that needs it.
- [ ] Personal data identified with retention.
- [ ] Planned checks listed; no results claimed.

## Boundaries

Assessing impact does not authorize writing migration files, running migrations or seeds, or touching a database that holds data. Those follow the project's `AGENTS.md` and need the owner's approval at implementation time.

**Handoff:** When a useful next step exists, suggest at most one matching skill with its concrete scope; in a host supporting namespaced plugin slash commands, show the exact command. Never auto-run the next skill or infer permission to merge, deploy or change persistent data.
