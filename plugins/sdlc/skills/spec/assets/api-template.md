<!--
Template for docs/features/FEAT-NNN-<slug>/api.md. Written by /sdlc:spec <FEAT> api.
The contract itself lives in the project's contract source (default docs/contracts/). This file maps the spec to it and
holds only what the contract format cannot express. Keep section numbers; write "None" where a section does not apply.
-->
# FEAT-NNN: <Feature name>: API

> **Status:** Draft
> **Owner:** <person or role>
> **Contract source:** <path to the editable contract entry point, e.g. docs/contracts/openapi.yaml>
> **Base revision:** <commit the contract was changed from>

## 1. Operations

| operationId | Method and path (or channel) | New / changed / existing / external | Auth |
|---|---|---|---|
| <createPasswordReset> | <POST /password-resets> | new | <public, rate-limited> |

## 2. Interaction inventory

| Interaction | Consumer → provider | Trust boundary | Notes |
|---|---|---|---|
| <request a reset> | <web app → API> | <public internet → API> | <…> |

## 3. Coverage

| AC | Operation(s) | Success | Refusals → status / error type |
|---|---|---|---|
| AC-001 | createPasswordReset | 202, empty body | <rate limited → 429 / rate-limited> |
| AC-002 | completePasswordReset | — | <link already used → 410 / reset-link-used> |

## 4. Error types added or used

| Error type | Status | Meaning (spec phrase) | Source |
|---|---|---|---|
| <reset-link-used> | <410> | <"link already used"> | <BR-001> |

## 5. Residual semantics

<!-- Only what the contract cannot express. Link each to its FR/BR. -->

- **Idempotency:** <…>
- **Concurrency:** <…>
- **Ordering, pagination, rate limits, long-running work:** <…>

## 6. Compatibility

| Operation | Change | Classification | Consumer impact and migration |
|---|---|---|---|
| <existing op> | <field added> | additive | <none> |

## 7. Conformance cases for implementation

- <AC-002 × completePasswordReset × reset-link-used: second use of the same link returns 410 and leaves the password unchanged>

## 8. Open decisions

None.

## Checklist

- [ ] Every `@api` AC is in §3.
- [ ] Every refusal maps to one status and one error type, listed in §4.
- [ ] Every operation has operationId, auth, success and error responses in the contract.
- [ ] Every change to an existing operation is classified in §6.
- [ ] Nothing exists that no AC or FR needs.
- [ ] Contract validation ran (command and result reported at the gate).
