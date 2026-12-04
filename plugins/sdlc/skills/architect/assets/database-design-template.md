<!--
Template for docs/architecture/database-design.md. Written by /sdlc:architect data.
-->
# Database Design: <Product name>

> **Status:** Draft
> **Owner:** <person or role>
> **Store(s):** <from tech-stack.md, with version>

## 1. Structures

| Entity | Table / collection | Owner block | Identity | Public ID? |
|---|---|---|---|---|
| <Member> | <members> | <API: Accounts> | <UUIDv7> | <yes, opaque> |

```mermaid
erDiagram
  MEMBER ||--o{ ORDER : places
```

## 2. Relationships and integrity

| Rule | Enforced by | Source |
|---|---|---|
| <one active email per member> | <partial unique index> | INV-01 |

## 3. Access patterns and indexes

| Pattern | Volume | Index |
|---|---|---|
| <orders of a member, newest first> | <≤ 200 per member> | <(member_id, created_at desc)> |

## 4. Transactions and concurrency

- **Isolation:** <…>
- **Concurrent updates:** <optimistic version column on …>
- **Idempotency:** <…>
- **Cross-boundary consistency:** <outbox | none needed: reason>

## 5. Lifecycle

- **Migrations:** <tool, forward-only, expand/contract>
- **Seeding:** <reference data, test data>
- **Retention and deletion:** <…>
- **Backup and restore:** <expectation>
- **Personal data:** <fields and classification>

## 6. Open decisions

None.
