<!--
Template for docs/features/FEAT-NNN-<slug>/data-impact.md. Written by /sdlc:spec <FEAT> data.
Intent only: no migration files, SQL to run, or results. Keep section numbers; write "None" where a section does not apply.
-->
# FEAT-NNN: <Feature name>: Data Impact

> **Status:** Draft
> **Owner:** <person or role>

## 1. Baseline

- **Base commit:** <sha>
- **Schema sources:** <paths, e.g. prisma/schema.prisma>
- **Latest migration:** <id or name>
- **Known only from the repository:** <what would need evidence from a real environment>

## 2. Access inventory

| Entity | Operation | Key / filter / order | Volume and frequency | Notes |
|---|---|---|---|---|
| <PasswordReset> | create | <by account id> | <≤ 5 per account per hour> | <…> |

## 3. Coverage

| AC | Entities | Operations | Change needed |
|---|---|---|---|
| AC-002 | PasswordReset | read, update | <add used_at> |

### Changes

| Change | Before → after | Classification |
|---|---|---|
| <PasswordReset.used_at> | <absent → nullable timestamp> | <additive column> |

## 4. Invariants and concurrency

| Rule or guard | Enforced by | Why at that level |
|---|---|---|
| <BR-001: a link is used once> | <conditional update `WHERE used_at IS NULL`, checked row count> | <two tabs can submit at once> |

## 5. Existing data and rollout

- **Affected rows:** <count or estimate, and how it was obtained>
- **Treatment of existing rows:** <default, backfill, cleanup, or left as is with reason>
- **Order:** <expand → deploy code → backfill → contract>
- **Irreversible points and recovery:** <…>

## 6. Lifecycle and privacy

- **Retention and deletion:** <…> (NFR-/constraint)
- **Personal data:** <fields and classification>
- **Audit:** <…>

## 7. Parallel work

None.

## 8. Verification obligations

- <clean initialisation on an empty database>
- <upgrade from a snapshot of the previous schema with representative rows>
- <concurrent completion of the same link: exactly one succeeds>

## 9. Open decisions

None.

## Checklist

- [ ] Baseline recorded.
- [ ] Every `@data` AC is in §3.
- [ ] Every change classified with before → after.
- [ ] Every stored-state rule and every duplicate/concurrent event has an enforcement mechanism.
- [ ] Existing data, rollout order, irreversible points and recovery stated.
- [ ] No migration file, runnable SQL or run result in this document.
