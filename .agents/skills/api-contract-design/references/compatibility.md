# Compatibility

Classify every change to a published operation. "Published" means any consumer outside the change itself may call it: another app, a mobile client already shipped, another team, a partner.

## Additive (safe)

- New operation or new optional query parameter.
- New optional request field with a default that preserves old behavior.
- New response field (consumers must ignore unknown fields; say so in the contract).
- New error type **only** for a condition that previously could not occur.
- Relaxing a constraint on input (longer max length, more accepted formats).

## Breaking

- Removing or renaming an operation, field, parameter, enum value or error type.
- Making an optional request field required; adding a required field.
- Tightening an input constraint (shorter max, narrower format, new required header).
- Changing a field's type, format, unit, meaning or nullability.
- Changing a status code or error type for an existing condition.
- Adding an enum value to a **response** field, unless the contract already told consumers to handle unknown values.
- Changing pagination, sort order defaults, auth requirements or rate limits in a way clients notice.

## Handling a breaking change

A breaking change is an owner decision. Present it with:

1. Who consumes the operation today (search the repository; ask about external consumers).
2. The migration path: a new versioned operation or field alongside the old one, a deprecation notice with a date (`Deprecation`/`Sunset` headers when the project uses them), and when the old one is removed.
3. The cost of not breaking (keeping both shapes, extra code, extra tests).

Prefer **expand, migrate, contract**: add the new shape, move consumers, then remove the old shape in a later change.

## Tooling

When available, compare the contract against its base revision with a diff tool (for example `oasdiff breaking base.yaml head.yaml`) and report its exact output. A tool's "no breaking changes" does not cover semantic changes (meaning, units, behavior); check those by reading.
