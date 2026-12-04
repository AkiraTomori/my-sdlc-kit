<!--
Template for docs/architecture/domain-model.md. Written by /sdlc:architect domain. No technology in this document.
-->
# Domain Model: <Product name>

> **Status:** Draft
> **Owner:** <person or role>

## 1. Scope

<What the model covers, from the PRD and catalog. What is external and modelled only at its boundary.>

## 2. Language

| Term | Meaning | Not to be confused with / rejected synonyms |
|---|---|---|
| <Member> | <a person with an active account> | <"user" (also covers visitors)> |

## 3. Areas

| Area | Responsibility | Features |
|---|---|---|
| <Accounts> | <identity, sign-in, recovery> | FEAT-001, FEAT-004 |

<Relationships between areas, and where a term changes meaning across them.>

## 4. Entities and lifecycles

### <Entity>

- **Identity:** <what identifies it>
- **States:** <list>; final: <list>
- **Transitions:** <event: from → to, guard>
- **Invalid events:** <behavior>

## 5. Invariants

| ID | Rule | Owner | Source |
|---|---|---|---|
| INV-01 | <a member has at most one active email> | <Accounts> | REQ-002 |

## 6. Fact ownership

| Fact | Owned (changed) by | Read by |
|---|---|---|
| <member email> | <Accounts> | <Notifications> |

## 7. Scenario walks

| Journey | Kind | Result |
|---|---|---|
| UJ-01 | success | <answered fully / gap found and fixed: …> |
| UJ-02 | refusal | <…> |

## 8. Open decisions

None.
