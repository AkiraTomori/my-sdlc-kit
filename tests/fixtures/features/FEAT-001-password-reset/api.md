# FEAT-001: Password reset by email: API

> **Status:** Approved 2026-12-02 (owner)
> **Owner:** owner
> **Contract source:** docs/contracts/openapi.yaml

## 1. Operations

| operationId | Method and path | New / changed | Auth |
|---|---|---|---|
| createPasswordReset | POST /password-resets | new | public |
| completePasswordReset | POST /password-resets/{token}/complete | new | public |

## 2. Interaction inventory

None beyond §1.

## 3. Coverage

| AC | Operation(s) | Success | Refusals → status / error type |
|---|---|---|---|
| AC-001 | createPasswordReset | 202 | — |
| AC-002 | completePasswordReset | 204 | link already used → 410 / reset-link-used |

## 4. Error types added or used

| Error type | Status | Meaning | Source |
|---|---|---|---|
| reset-link-used | 410 | "link already used" | BR-001 |

## 5. Residual semantics

None.

## 6. Compatibility

None: new operations only.

## 7. Conformance cases for implementation

- AC-002 × completePasswordReset × reset-link-used.

## 8. Open decisions

None.
