# Acceptance: FEAT-001 Password reset

> **Status:** Approved 2026-12-07 (owner)
> **Verified at:** 2222222222222222222222222222222222222222

## 1. Acceptance matrix

| AC | Merged in | Code | Test | Result |
|---|---|---|---|---|
| AC-001 | #12 | `src/reset/request.ts:18` | `password-reset.spec.ts` "sends one email, same response" | passed |
| AC-002 | #12 | `src/reset/complete.ts:41` | `password-reset.spec.ts` "refuses a used link" | passed |

## 2. Integration and acceptance checks

| Check | ACs | Command | Result |
|---|---|---|---|
| CHK-001 | AC-001 | `npm run test:e2e -- reset` | passed |

## 3. Gaps

None.

## 4. Browser checks

| Screen and state | AC | Viewport | Method | Result | Evidence |
|---|---|---|---|---|---|
| Forgot password: success | AC-001 | 390x844, 1280x800 | Playwright + axe | passed | `npm run test:e2e -- reset` |
| Set new password: link used | AC-002 | 390x844, 1280x800 | Playwright + axe | passed | `npm run test:e2e -- reset` |
