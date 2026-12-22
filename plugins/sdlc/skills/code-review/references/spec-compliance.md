# Spec Compliance

How to check a change against the approved spec set. Used by `code-review` and by `implement` §7 as a self-check.

## 1. Requirement matrix

List every AC, FR and BR inside the slice's scope (`design.md` §2; for a whole feature, all of `spec.md`). Read the scenario text and the rule, not only the ID.

| ID | Requirement (short) | Status | Code | Test (level) |
|---|---|---|---|---|
| AC-002 | used link refused, password unchanged | Implemented | `src/reset/complete.ts:41` conditional update | `password-reset.spec.ts` "refuses a used link" (API) |
| BR-001 | link valid 30 min, once | Partial | expiry checked at `:37`; single use at `:41` | expiry boundary not tested |
| FR-002 | same response whether or not the email exists | Incorrect | `request.ts:22` returns 404 for unknown email | — |

**Status:**

- **Implemented**: every condition of the requirement holds in the code, and a test at the planned level would fail if it did not.
- **Partial**: some conditions or cases hold; name the missing ones.
- **Missing**: no implementation found in the change or the code it relies on.
- **Incorrect**: implemented differently from the requirement; quote both.
- **Not verifiable**: cannot be established by reading (a measured quality target, an external system); say what would verify it.

A row without a test is not *Implemented*: it is *Partial*, with a test finding (the validator rejects it otherwise). A test that does not cite or clearly prove its AC is weak evidence; say so.

Trace each scenario through the code: its `Given` state, its `When` entry point, every `Then` including "is unchanged" lines. Refusals and "unchanged" assertions are where most defects hide.

## 2. API conformance (`@api` ACs)

| Check | Against |
|---|---|
| Every operation in `api.md` §1 exists with the same method, path and `operationId` | contract |
| Request validation matches the schema constraints (required, length, format, enum) | contract schemas |
| Each outcome returns the status and error type in `api.md` §3 | `api.md` §3–§4 |
| Error bodies follow the project error model; no internal details leak | `api.md` §4, conventions |
| Auth requirement and authorization per operation | contract `security`, `spec.md` §3 |
| Idempotency, concurrency and pagination as in `api.md` §5 | `api.md` §5 |
| No operation, field or error type that the contract does not have | contract |
| Generated code not edited by hand; contract and code agree | contract |

## 3. Data conformance (`@data` ACs)

| Check | Against |
|---|---|
| Structures and columns as in the change list, before → after | `data-impact.md` §3 |
| Each invariant enforced at the stated level (constraint, index, transaction, conditional write) | `data-impact.md` §4 |
| Each duplicate or concurrent event handled by the named mechanism, and tested with real concurrency where stated | `data-impact.md` §4, `spec.md` §6 |
| Migration follows the stated order and safety rules; applied migrations not edited | `data-impact.md` §5, migration conventions |
| Personal data and retention handled as stated | `data-impact.md` §6 |
| The verification obligations have tests | `data-impact.md` §8 |

## 4. UI conformance (`@ui` ACs)

| Check | Against |
|---|---|
| Every screen and every state in the state matrix is implemented (or `n/a` as documented) | `ui.md` §3 |
| Each error type that can reach a screen has its state and copy | `ui.md` §3, `api.md` §4 |
| Copy uses the keys and texts in `ui.md` §6; no hard-coded strings | `ui.md` §6 |
| Only tokens from `docs/ui/tokens.css`; shared components reused, not re-created | `docs/ui/README.md` |
| Focus targets, announcements, keyboard behavior as specified | `ui.md` §3, §7 |
| Responsive behavior at the supported viewports | `ui.md` §7, `docs/ui/README.md` §3 |

## 5. Scope

List behavior in the diff that no AC, FR, BR or design section asks for. It is a finding only when it contradicts a non-goal (`spec.md` §2, `design.md` §2), adds unapproved surface (operation, field, screen, table, dependency) or changes existing behavior without a source. Otherwise list it for the owner without a class.
