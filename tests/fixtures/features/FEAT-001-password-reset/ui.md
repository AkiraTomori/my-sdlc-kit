# FEAT-001: Password reset by email: UI

> **Status:** Approved 2026-12-04 (owner)
> **Owner:** owner
> **Prototype:** [ui-prototype/README.md](ui-prototype/README.md)

## 1. Summary

The visitor requests a link from the sign-in screen and sets a new password from the link.

## 2. Screens and flow

| Screen | Entry point | Actor | New or changed |
|---|---|---|---|
| Forgot password | /forgot-password | visitor | new |
| Set new password | /reset/{token} | account owner | new |

## 3. State matrix

### Set new password

| State | Sees | Can do | Focus |
|---|---|---|---|
| reset-link-used | message reset.used | request a new link | message |

## 4. Coverage

| AC | Screen(s) | State(s) | Copy key |
|---|---|---|---|
| AC-001 | Forgot password | success | reset.sent |
| AC-002 | Set new password | reset-link-used | reset.used |

## 5. Interaction rules

None.

## 6. Copy

| Key | Text | Notes |
|---|---|---|
| reset.sent | Check your email for a reset link. | — |
| reset.used | This link has already been used. | — |

## 7. Accessibility and responsive behavior

None beyond the global rules.

## 8. Open decisions

None.
