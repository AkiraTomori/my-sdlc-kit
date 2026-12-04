# FEAT-001: Password reset by email: Data Impact

> **Status:** Approved 2026-12-03 (owner)
> **Owner:** owner

## 1. Baseline

- **Base commit:** 0000000
- **Schema sources:** prisma/schema.prisma

## 2. Access inventory

| Entity | Operation | Key | Volume | Notes |
|---|---|---|---|---|
| PasswordReset | create, update | token hash | low | — |

## 3. Coverage

| AC | Entities | Operations | Change needed |
|---|---|---|---|
| AC-002 | PasswordReset | update | new table |

## 4. Invariants and concurrency

| Rule | Enforced by | Why |
|---|---|---|
| BR-001 used once | conditional update on used_at IS NULL | concurrent completion |

## 5. Existing data and rollout

None: new table.

## 6. Lifecycle and privacy

None.

## 7. Parallel work

None.

## 8. Verification obligations

- Concurrent completion: exactly one succeeds.

## 9. Open decisions

None.
