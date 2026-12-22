# Design: FEAT-001 Password reset by email

**APPROVED 2026-12-04** (D1: option A) · review round 2

## 1. Objective

A visitor who forgot the password gets one single-use link and sets a new password with it.

## 2. Scope

AC-001, AC-002. Out: account recovery without email.

## 3. Decisions for the owner

- **D1:** store a hash of the token, not the token. Option A (chosen): SHA-256 hash with expiry.

## 4. Data

See data-impact.md.

## 5. Contract changes

See api.md.

## 6. States, failures and recovery

A used or expired link is refused and nothing changes.

## 7. Backend structure

`src/reset/` module.

## 8. Frontend structure

Two screens from ui.md.

## 9. Spike questions

None.

## 10. Test strategy and budget

| Behavior | IDs | Layer | Test (extend / new) | Method | Why not test-first |
|---|---|---|---|---|---|
| request sends one email, same response | AC-001, FR-001, FR-002 | API | new `password-reset.spec.ts` | test-first | — |
| a used link is refused | AC-002, BR-001 | API | extend `password-reset.spec.ts` | test-first | — |

## 11. Order of work

1. Token store and request endpoint (AC-001).
2. Completion endpoint (AC-002).

## 12. Documents to update with the PR

None.

## 13. Exposure boundary

Behind the `password-reset` feature flag until release.

## 14. Existing code

| Need | Decision | Existing code | Why |
|---|---|---|---|
| validate the email address | reuse | `src/shared/validation.ts` `isEmail` | same rule as sign-up |
| send the reset email | extend | `src/mail/mail.service.ts` `MailService.send` | new template only |
| store the reset token | new | — | searched `token`, `expiresAt`: only sessions, which are not single-use |
