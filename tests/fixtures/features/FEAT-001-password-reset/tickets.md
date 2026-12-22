# FEAT-001: Password reset by email — Tickets

> **Status:** Approved 2026-12-05 (owner)

## 1. Tickets

| Ticket | Title | ACs | Depends on | State |
|---|---|---|---|---|
| FEAT-001-T01 | Reset by email, end to end | AC-001, AC-002 | none | DONE |

## 2. Ticket details

### FEAT-001-T01: Reset by email, end to end

- **Result:** a visitor resets the password with one single-use link

#### Tasks

| Task | Covers | Test first | State |
|---|---|---|---|
| FEAT-001-T01-K01 | AC-001; design §11 step 1 | `password-reset.spec.ts` "sends one email, same response" | DONE |
| FEAT-001-T01-K02 | AC-002; design §11 step 2 | `password-reset.spec.ts` "refuses a used link" | DONE |

#### Reuse

None: covered by design §14.
