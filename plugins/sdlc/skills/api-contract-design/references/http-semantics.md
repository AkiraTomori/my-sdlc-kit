# HTTP Semantics

Defaults for HTTP APIs. A project convention that differs wins; note the difference in the contract's README once.

## Resources and methods

| Intent | Method | Success | Notes |
|---|---|---|---|
| Read one | `GET /things/{id}` | 200 | 404 when it does not exist **or** the caller may not know it exists |
| List | `GET /things` | 200 | always paginated (below) |
| Create, server assigns ID | `POST /things` | 201 + `Location` | idempotency key when clients retry |
| Create or replace at known ID | `PUT /things/{id}` | 200 / 201 | idempotent by definition |
| Partial update | `PATCH /things/{id}` | 200 | JSON Merge Patch unless the project uses JSON Patch |
| Delete | `DELETE /things/{id}` | 204 | repeat delete → 204 or 404, choose once per project |
| Action that is not CRUD | `POST /things/{id}/<verb>` | 200 / 202 | name the domain action (`/cancel`, `/approve`) |
| Accepted, finishes later | any | 202 + status resource | client polls `GET /operations/{id}` or receives a webhook |

Plural nouns, kebab-case paths, one casing for fields (follow the project). No verbs in resource paths except action sub-resources.

## Status codes

| Code | Use for |
|---|---|
| 400 | malformed request or schema validation failure (with field-level details) |
| 401 | missing or invalid authentication |
| 403 | authenticated, not allowed, **and** revealing existence is acceptable |
| 404 | not found, or not allowed when existence must stay hidden |
| 409 | conflicts with current state (duplicate, wrong lifecycle state, version mismatch without preconditions) |
| 410 | existed and is permanently gone (expired or used one-time resources) |
| 412 | `If-Match` precondition failed |
| 422 | well-formed and valid by schema, but violates a business rule (use only if the project distinguishes it from 409/400) |
| 428 | precondition required (update without `If-Match` where it is mandatory) |
| 429 | rate limited, with `Retry-After` |
| 503 | temporarily unavailable, with `Retry-After` when known |

Never `200` with an error body. Never `500` for a condition the spec names.

## Collections

- Cursor pagination by default (`?cursor=&limit=`), returning `nextCursor` (null at the end). Offset only for small, stable sets.
- A maximum `limit`, stated in the schema. A default `limit`.
- A deterministic sort with a unique tiebreaker (e.g. `createdAt desc, id desc`).
- Filters named after fields; unknown filters are a 400, not ignored silently.

## Idempotency and retries

- `GET`, `PUT`, `DELETE` are idempotent by definition: keep them so.
- A `POST` that creates or charges something and may be retried takes an `Idempotency-Key` header. The same key with the same body replays the first response; the same key with a different body is a 409 or 422. State how long keys are kept.

## Concurrency

- Updates to shared resources use optimistic concurrency: responses carry `ETag` (or a `version` field); updates send `If-Match`; mismatch → 412.
- State in the contract which operations require `If-Match` (→ 428 when missing).

## Authentication and authorization

- Each operation declares its `security` requirement, including `[]` for public ones, so nothing is public by accident.
- Authorization rules (who may act on which resource) are linked to the spec's actors and rules, not re-invented in the contract.
- Responses to unauthorized callers reveal no more than the spec allows (existence, counts, timing).

## Events and webhooks

- Name events in the past tense (`password_reset.completed`). Include an event ID, type, occurrence time and schema version.
- Consumers must tolerate duplicates and out-of-order delivery; say so in the contract.
- Webhooks are signed; the signature scheme and retry schedule are documented.
