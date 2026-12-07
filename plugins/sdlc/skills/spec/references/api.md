# Step: api

**Produces:** `docs/features/FEAT-NNN-<slug>/api.md` from [api-template.md](../assets/api-template.md), and the new or changed definitions in the project's contract source (default `docs/contracts/`).
**Owns:** every consumer-visible interface the feature adds, changes or depends on: operations, schemas, status codes, error types, idempotency, concurrency and compatibility.
**Does not own:** behavior (already approved in `spec.md`), storage (data step), screens (ui step), handler or service code (implementation).

## 1. Entry check

- [ ] `spec.md` is **Approved**.
- [ ] `spec.md` §11 marks `api` *Required*. If *Not applicable*, report the recorded basis, create nothing, and give `Next`.
- [ ] No open `OD` in `spec.md` blocks an `@api` scenario.

## 2. Read set

**Must read**
- `spec.md`: §3 actors and permissions, §4 rules, §5 requirements, §6 transitions, and every scenario tagged `@api`.
- [api-contract-design](../../api-contract-design/SKILL.md) and the references it tells you to load.
- The contract source and `docs/contracts/README.md` (layout, entry point, validate/lint commands), if they exist.
- The project's API conventions and authentication design (from *Project records* in `AGENTS.md`).

**Read when**
- An `@api` scenario touches an existing operation → that operation's current definition and its consumers (search the repository for its `operationId` or path).
- The feature calls an external provider → the provider's authoritative documentation at a pinned version. Record the version.
- The project has no contract source yet → its ADRs or tech-stack record for the chosen protocol and format. If none exists, the layout and format are an owner decision (`OD`).

## 3. Applicability

Applies exactly when at least one AC carries `@api` (recorded in `spec.md` §11).

## 4. Procedure

1. **Inventory interactions (api.md §2).** For every `@api` AC, list each interaction it needs: consumer, provider, direction (request/response, event, webhook), trust boundary crossed, and whether the interface is *new*, *existing unchanged*, *existing changed* or *external*.
2. **Choose the shape.** For new and changed operations, follow [api-contract-design](../../api-contract-design/SKILL.md): resource and method choice, request and response schemas, status codes, error model, pagination, idempotency and concurrency, using the project's existing conventions first. Never introduce a second style next to an established one without an owner decision.
3. **Write the contract at its source.** Edit the editable contract file(s) only; bundles and generated clients are derived. Give every operation a stable `operationId`. Every response the coverage table uses is defined. Every example is valid against its schema; deliberately invalid examples are labelled test fixtures.
4. **Map outcomes (api.md §3, Coverage).** For every `@api` AC, one row: the AC, the operation(s), the success response, and **each refusal named in the scenario** mapped to a status code and an error type. Every refusal phrase in the spec (e.g. "refused as 'link already used'") maps to exactly one error type, and every error type the feature adds is listed in §4 of `api.md`.
5. **Record residual semantics (api.md §5).** Only what the contract format cannot express, each linked to the FR/BR it serves: idempotency keys and replay window, optimistic concurrency (ETag/version), ordering, rate limits, long-running operations, auth scopes per operation.
6. **Classify compatibility (api.md §6).** For every *existing changed* operation, classify each change as additive or breaking using [compatibility.md](../../api-contract-design/references/compatibility.md). A breaking change is an owner decision (`OD`) with a migration path for consumers. It never ships silently.
7. **Derive conformance cases (api.md §7).** List the cases implementation must test: AC × operation × outcome, including each error type and each auth denial. Do not claim any of them pass.
8. **Validate.** Run the contract validate and lint commands named in `docs/contracts/README.md`, and a breaking-change diff against the base revision if the project has one. Report the exact command and output. If no command is verified, apply the api-contract-design checklist by hand and say so.

## 5. Self-check

- [ ] Every `@api` AC appears in the Coverage table with at least one operation.
- [ ] Every refusal in an `@api` scenario maps to one status code and one error type.
- [ ] Every operation has an `operationId`, auth requirement, success response and every listed error response.
- [ ] Every request field that the spec constrains (limits, formats, required) carries that constraint in the schema.
- [ ] No business rule is restated in the contract beyond what validation needs; rules are linked to `BR-`.
- [ ] Every change to an existing operation is classified; every breaking change has an approved `OD` or is removed.
- [ ] No operation, field or error exists that no AC or FR needs.
- [ ] External interfaces are pinned to a version and not edited.
- [ ] Contract validation ran, or its absence is reported.
- [ ] `check-spec.mjs` passes for this folder, or its absence is reported.

## 6. Gate

Present the contract diff together with `api.md`. Under **Coverage**, show the AC → operation → outcome table. Call out every breaking change and every new error type. On approval, set `Status: Approved YYYY-MM-DD (<owner>)` in `api.md`. If the project's `docs/contracts/README.md` was created or changed, it is part of the same approval.

**Next:** `data` if *Required* in `spec.md` §11, else `ui` if *Required*, else `check`.
