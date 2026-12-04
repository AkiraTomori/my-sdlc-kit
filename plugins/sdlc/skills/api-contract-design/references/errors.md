# Error Model

Default: Problem Details (RFC 9457, `application/problem+json`). Use the project's existing model if it has one, and apply the same rules to it.

## Shape

```json
{
  "type": "https://errors.example.com/reset-link-used",
  "title": "Reset link already used",
  "status": 410,
  "detail": "This password reset link has already been used.",
  "code": "reset-link-used",
  "errors": [{ "field": "password", "code": "too-short", "message": "…" }]
}
```

- `type` (or a stable `code`) is the identifier clients branch on. It never changes once published.
- `title` is fixed per type; `detail` may vary per occurrence and is safe to show a user only when the contract says so.
- `errors[]` is used only for validation failures, one entry per invalid field.

## Choosing error types

1. One type per refusal **the consumer must handle differently**. If two refusals lead to the same client behavior and the same message, they may share a type.
2. Name types after the domain reason (`reset-link-used`, `insufficient-balance`), not the HTTP status (`conflict`).
3. Every refusal named in an acceptance criterion maps to exactly one type and one status code.
4. Document each type once (in a shared `components/responses` or an error catalog) and reference it from operations.

## What never goes in an error

- Stack traces, SQL, internal hostnames, internal IDs of other tenants.
- Different messages or timings that reveal whether an account, email or resource exists, when the spec says it must not.
- Wording that blames the user for a server fault.
