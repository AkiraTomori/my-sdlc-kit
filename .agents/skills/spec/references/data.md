# Step: data

**Produces:** `docs/features/FEAT-NNN-<slug>/data-impact.md` from [data-impact-template.md](../assets/data-impact-template.md).
**Owns:** how the feature reads, writes, derives, protects and retains persistent data, measured against a pinned baseline; the intent and order of any schema or data change; the checks implementation must pass.
**Does not own:** migration files, ORM code, seeds or running anything against a database. Those are implementation, and touching data that already exists needs the owner's separate approval under `AGENTS.md`.

## 1. Entry check

- [ ] `spec.md` is **Approved**.
- [ ] If `spec.md` §11 marks `api` *Required*, `api.md` is **Approved**.
- [ ] `spec.md` §11 marks `data` *Required*. If *Not applicable*, report the recorded basis, create nothing, and give `Next`.

## 2. Read set

**Must read**
- `spec.md`: §4 rules, §6 transitions (including duplicate and concurrent events), §7 retention and privacy requirements, every scenario tagged `@data`.
- `api.md` §5 (idempotency and concurrency need storage), when it exists.
- The schema baseline: the project's schema source (ORM schema or DDL) and its migration history, at the current base commit.
- The project's database design document and data conventions, if *Project records* lists them.
- [data-impact](../../data-impact/SKILL.md) and the references it tells you to load.

**Read when**
- The feature adds an entity or relationship → [database](../../database/SKILL.md) (*During product/design work*).
- Ownership of a fact is unclear between features or modules → [domain-modeling](../../domain-modeling/SKILL.md).
- Another feature's `data-impact.md` (Draft or Approved, not yet implemented) touches the same structures → that file.

## 3. Applicability

Applies exactly when at least one AC carries `@data`. Changing what is read, how it is filtered, an invariant or a retention rule counts even when the schema does not change.

## 4. Procedure

1. **Pin the baseline (§1).** Record the base commit, the schema source files and the latest migration ID. State what is known only from the repository and what would need evidence from a real environment. Never assume a migration has been applied anywhere.
2. **Inventory access (§2).** For every `@data` AC: the entity, operation (create/read/update/delete/derive), key or filter, ordering, expected volume and frequency (or "unknown" as an `OD` when it changes the design).
3. **Decide sufficiency (§3).** For each entity touched, state whether the current structures suffice. For each change, classify it with [change-classification.md](../../data-impact/references/change-classification.md) and give before → after.
4. **Place every invariant (§4).** For every BR and transition guard that depends on stored state, state where it is enforced (database constraint, unique index, transaction, lock, application check) and why that level. For every duplicate or concurrent event in `spec.md` §6, name the mechanism that makes the specified outcome true.
5. **Plan existing data (§5).** Count or estimate the affected rows, say how existing rows are treated (default, backfill, cleanup, left invalid with a reason), and give the rollout order relative to code using [migration-safety.md](../../data-impact/references/migration-safety.md). Mark every irreversible point and how to recover before it.
6. **Lifecycle and privacy (§6).** Retention, deletion or anonymisation, personal-data classification, audit needs, each linked to its NFR or constraint.
7. **Parallel work (§7).** List other features or branches that change the same structures, the order they must land in, and which one owns each shared prerequisite. An unmerged proposal is not part of the baseline.
8. **Verification obligations (§8).** The checks implementation must pass: clean initialisation on an empty store; upgrade from a representative prior state with data when a migration is planned; each constraint and each concurrency mechanism from step 4. Planned checks are not evidence; do not record results here.
9. **Validate.** Run `check-spec.mjs`. Read the template's checklist line by line.

## 5. Self-check

- [ ] The baseline commit and schema sources are recorded.
- [ ] Every `@data` AC appears in the Coverage table.
- [ ] Every change is classified, with before → after.
- [ ] Every stored-state BR and guard has an enforcement level and reason.
- [ ] Every duplicate or concurrent event in `spec.md` §6 has a named mechanism.
- [ ] Existing-data treatment, rollout order, irreversible points and recovery are stated, or `None` with the reason.
- [ ] Every field the api step persists has a home; no stored field exists that no AC, FR or NFR needs.
- [ ] No migration file, SQL to run or result of a run is in the document.
- [ ] `check-spec.mjs` passes for this folder, or its absence is reported.

## 6. Gate

Present `data-impact.md`. Under **Coverage**, show AC → entity → operation, and list every irreversible step and every change to existing data separately, because those need the owner's attention most. On approval, set `Status: Approved YYYY-MM-DD (<owner>)`. Approval of this document is approval of the *intent*; running a migration on a database with data still needs its own approval at implementation time.

**Next:** `ui` if *Required* in `spec.md` §11, else `check`.
