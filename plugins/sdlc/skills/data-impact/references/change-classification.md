# Change Classification

Classify each persistent-data change. The class decides how carefully it must be rolled out ([migration-safety.md](migration-safety.md)).

| Class | Examples | Old code still works? | Existing rows | Risk |
|---|---|---|---|---|
| **No schema change** | new query, new filter, new read path, changed invariant enforced in code | yes | unaffected | access pattern and index needs |
| **Additive** | new table, new nullable column, new column with a constant default, new non-unique index | yes | unaffected | lock time of index builds on large tables |
| **Widening** | longer varchar, int → bigint, NOT NULL → NULL, adding an enum value | usually | unaffected | type rewrite on some engines |
| **Narrowing** | shorter length, NULL → NOT NULL, new CHECK, new UNIQUE, new foreign key | no, until rows comply | **must be verified or fixed first** | failing migration, data loss if truncated |
| **Rename / move** | rename column or table, split or merge tables | no | moved | needs expand → migrate → contract |
| **Type or meaning change** | string → enum, cents → decimal, local → UTC time | no | converted | silent corruption if conversion is wrong |
| **Backfill** | compute a value for existing rows | yes | rewritten | long-running writes, locks, partial runs |
| **Removal** | drop column, table, index or constraint | only if nothing reads it | **lost** | irreversible without backup |

For each change, record:

1. Class.
2. Before → after.
3. Which code reads or writes it today (search the repository).
4. Whether existing rows already satisfy the new shape, and how that was established (query in a safe environment, constraint in schema, or unknown → owner question).
