# Step: data

**Produces:** `docs/architecture/database-design.md` from [database-design-template.md](../assets/database-design-template.md), plus ADRs for significant persistence decisions.
**Owns:** the logical and physical data model for the chosen store(s), ownership of each table or collection, integrity constraints, indexing strategy from access patterns, transactions and concurrency approach, migration and seeding approach, retention, backup and privacy.
**Does not own:** per-feature changes (each feature's `data-impact.md`), migration files.

## 1. Entry check

- [ ] `tech-stack.md` is **Approved** and names the store(s).
- [ ] The Blueprint set marks `data` *Required*. Otherwise report the basis and give `Next`.

## 2. Read set

**Must read**
- `domain-model.md`: entities, lifecycles, invariants, fact ownership.
- `system-design.md`: building blocks and their owned data, consistency decisions, ADRs.
- `tech-stack.md`: the store, its version and its capabilities.
- `PRD.md` §8 quality (volumes, latency), §10 data overview (sensitivity, retention).
- [database](../../database/SKILL.md).

**Read when**
- A store already exists → its schema and migration history, and [data-impact](../../data-impact/SKILL.md).

## 3. Applicability

As recorded in the Blueprint set.

## 4. Procedure

1. **Map entities to structures (§1).** For each domain entity: table or collection, owner block, identity strategy (and whether IDs are exposed publicly), lifecycle columns.
2. **Relationships and integrity (§2).** Keys, foreign keys, uniqueness, checks, nullability, deletion behavior. Every domain invariant that the store can enforce is enforced there, or the reason it is not.
3. **Access patterns and indexes (§3).** The main reads and writes from the journeys, with expected volume; one index per access pattern that needs it.
4. **Transactions and concurrency (§4).** Isolation level, optimistic versioning or locking, idempotency storage, outbox or equivalent for cross-boundary consistency if the system design calls for it.
5. **Lifecycle (§5).** Migration tool and rules (forward-only, expand/contract), seeding of reference and test data, retention and deletion, backup and restore expectations, personal data classification.
6. **Decide with options.** Normalisation choices, multi-tenancy model, soft vs hard delete, ID strategy: compare options and record ADRs when the bar is met.

## 5. Self-check

- [ ] Every domain entity with persistent state has a structure and an owner.
- [ ] Every invariant is enforced at a stated level with a reason.
- [ ] Every index traces to an access pattern.
- [ ] Concurrency and idempotency approaches are stated.
- [ ] Migration, seeding, retention, backup and personal-data handling are stated.
- [ ] `check-foundation.mjs` passes, or its absence is reported.

## 6. Gate

Present the model (an ER diagram helps), the integrity and concurrency decisions and the ADRs. On approval, set `Status: Approved YYYY-MM-DD (<owner>)`.

**Next:** `ui` if Required, else `conventions`.
