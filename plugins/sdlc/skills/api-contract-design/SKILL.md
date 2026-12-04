---
name: api-contract-design
description: Design or review a consumer-visible interface contract (HTTP/REST with OpenAPI by default; also events, webhooks, RPC) covering resources, methods, status codes, errors, pagination, idempotency, concurrency and compatibility; use when an API is added, changed or reviewed.
argument-hint: "[interface-or-operations]"
---

# API Contract Design

**Invocation scope:** $ARGUMENTS. If absent, use the interfaces named by the calling step or task; ask when the boundary is unclear.

A contract is what consumers may rely on. Design it from the behavior it must expose, in the style the project already uses, and change it without breaking existing consumers unless the owner accepts the break.

## Method

1. **Start from behavior.** List the actor outcomes and refusals the interface must expose (from the spec's acceptance criteria). Every operation, field and error type must trace to one of them.
2. **Follow the house style first.** Read the existing contract and API conventions. Reuse naming, casing, envelope, pagination, error model, auth scheme and versioning. A new style beside an established one needs an owner decision.
3. **Shape the operations.** Apply [http-semantics.md](references/http-semantics.md): resources and methods, status codes, collections, idempotency, concurrency, async work, auth per operation.
4. **Define errors.** Apply [errors.md](references/errors.md): one error type per distinct refusal the consumer must handle differently, with stable identifiers.
5. **Check compatibility.** For every change to an existing operation, apply [compatibility.md](references/compatibility.md) and classify it additive or breaking.
6. **Write it at the source.** One editable source per definition (OpenAPI 3.1 YAML by default). Stable `operationId`s. Reusable schemas in `components`. Examples valid against their schemas.
7. **Verify.** Run the project's validate/lint commands and a breaking-change diff if available. Then walk the checklist below.

## Checklist

- [ ] Every operation, field and error type traces to an acceptance criterion, requirement or approved decision.
- [ ] Every operation has: `operationId`, summary, auth requirement, request schema, success response, every error response it can return.
- [ ] Constraints from the spec (required, length, range, format, enum) are in the schema, not only in prose.
- [ ] Status codes follow [http-semantics.md](references/http-semantics.md); no `200` with an error body.
- [ ] Errors use the project's error model; each type has a stable identifier and is documented once.
- [ ] Collections have a bounded page size, a stable sort and a documented cursor or offset.
- [ ] Unsafe retried operations are idempotent or document why not; concurrent updates have a stated mechanism.
- [ ] No internal identifiers, stack traces, database errors or timing differences reveal information across a trust boundary.
- [ ] Every change to an existing operation is classified; breaking changes have an approved decision and a consumer migration path.
- [ ] Validation and lint ran; output reported exactly.

## Boundaries

Designing a contract does not authorize implementing handlers, generating clients into the repository, or publishing the contract externally. Business rules are linked from the contract, not restated in descriptions beyond what a consumer needs.

**Handoff:** When a useful next step exists, suggest at most one matching skill with its concrete scope; in a host supporting namespaced plugin slash commands, show the exact command. Never auto-run the next skill or infer permission to merge, deploy or change persistent data.
