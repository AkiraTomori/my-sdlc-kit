# FEAT-001: Password reset by email

> **Status:** Approved 2026-12-01 (owner)
> **Owner:** owner
> **Claims:** REQ-004
> **Depends on:** none

## 1. Context

Registered users who forget their password cannot sign in and today must contact support. This feature lets them set a new password through a one-time link sent to their account email. Sign-in itself does not change.

## 2. Scope

### In scope

- Requesting a reset link from the sign-in screen.
- Setting a new password through the link.

### Out of scope

- Resetting by SMS → never.
- Changing the email address → FEAT-007.

## 3. Actors and flow

### Actors

- **Visitor:** may request a reset for any email; never learns whether an account exists.

### Preconditions

- The visitor is not signed in.

### Main flow

1. The visitor requests a reset for an email → they are told an email is on its way.
2. The account owner opens the link and sets a new password → they are signed in.

## 4. Business rules

- **BR-001:** A reset link is valid for 30 minutes and can be used once. _(Source: REQ-004)_

## 5. Functional requirements

- **FR-001:** The system MUST send one reset email when a reset is requested for an active account. _(Source: REQ-004)_
- **FR-002:** The system MUST give the same response whether or not the email belongs to an account. _(Source: REQ-004)_
- **FR-003:** The system MUST refuse a link that was already used or is older than 30 minutes. _(Source: BR-001)_

## 6. State transitions

Entity: reset link. States: issued, used, expired.

| From | Event | Guard | Outcome | Observable effect |
|---|---|---|---|---|
| issued | complete | within 30 minutes | Accepted → used | password changed |
| used | complete | — | Rejected, stays used | refused as "link already used"; password unchanged |

- **Unlisted combinations:** refused as "link expired".
- **Duplicate event:** as "used".
- **Concurrent events:** exactly one completion succeeds.

## 7. Quality requirements

None: project-wide targets apply.

## 8. Constraints

None.

## 9. Acceptance criteria

```gherkin
Feature: Password reset by email

  @AC-001 @FR-001 @FR-002 @api @ui @acceptance
  Scenario: Request a reset link
    Given the visitor is on the sign-in screen
    When they request a password reset for "an@example.com"
    Then they see that a reset email is on its way

  Rule: BR-001 A reset link is valid for 30 minutes and only once

    @AC-002 @BR-001 @FR-003 @api @data @ui
    Scenario: A used link cannot be used again
      Given the account has set a new password with link "L1"
      When the link "L1" is opened again
      Then the reset is refused as "link already used"
      And the account's password is unchanged
```

## 10. Open decisions

None.

## 11. Specification set

| Step | Applicability | Basis | Artifact |
|---|---|---|---|
| api | Required | AC-001, AC-002 are @api | [api.md](api.md) |
| data | Required | AC-002 is @data | [data-impact.md](data-impact.md) |
| ui | Required | AC-001, AC-002 are @ui | [ui.md](ui.md) |
