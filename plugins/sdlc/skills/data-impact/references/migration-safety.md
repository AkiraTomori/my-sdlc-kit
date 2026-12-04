# Migration Safety

Rules for planning how a data change reaches an environment that already holds data. This is planning; running anything is implementation and needs approval.

## Expand → migrate → contract

For any change that is not purely additive:

1. **Expand:** add the new structure alongside the old (new column, new table, nullable). Old code keeps working.
2. **Dual write / read new:** deploy code that writes both shapes, or writes new and reads with fallback.
3. **Backfill:** fill the new structure for existing rows, in bounded batches, resumable, idempotent.
4. **Verify:** check that old and new agree (counts, sampled rows, constraint validation).
5. **Switch reads** to the new structure only.
6. **Contract:** remove the old structure in a **later** change, after no deployed code reads it.

Each step is deployable and reversible on its own, until contract.

## Rules

- A migration and the code that needs it must not depend on being deployed at the same instant. State which goes first.
- Add constraints in two phases where the engine supports it (`NOT VALID` then `VALIDATE`), so existing rows are checked without a long lock.
- Build indexes on large tables without blocking writes where the engine supports it (e.g. `CREATE INDEX CONCURRENTLY`).
- Never edit a migration that has been applied in any shared environment; add a new one.
- A backfill is code: batch size, ordering key, restart point, and what happens on a partial run.
- Mark every **irreversible point** (drop, destructive conversion). Before it: a backup or export and a tested restore path, or the owner's explicit acceptance of the loss.

## What to write in the plan

| Item | Content |
|---|---|
| Affected rows | count or estimate, and how it was obtained |
| Treatment | default, backfill, cleanup, or left as is with a reason |
| Order | numbered steps, with what is deployed at each |
| Irreversible points | which step, and the recovery path before it |
| Checks | clean initialisation; upgrade from a representative prior snapshot; post-migration data checks |
