<!--
Template for docs/features/FEAT-NNN-<slug>/spec.md. Written by /sdlc:spec <FEAT> behavior.
Replace every <...>. Keep all section numbers; write "None" (with the reason) in a section that does not apply.
Remove these comments. The validator parses the Status line, the ID lines, the gherkin block in §9 and the table in §11.
-->
# FEAT-NNN: <Feature name>

> **Status:** Draft
> **Owner:** <person or role who approves this spec>
> **Claims:** <REQ-NNN, UJ-NN from the PRD, or "no PRD">
> **Depends on:** <FEAT-NNN list, or "none">
> **Basis:** <set on approval: the value check-foundation.mjs reports; it changes when the claimed PRD or catalog entries change>

## 1. Context

<At most five sentences: who has which problem, what changes for them, what stays the same. Link existing authoritative context instead of rewriting it.>

## 2. Scope

### In scope

- <capability, with its boundary>

### Out of scope

- <excluded need> → <where it goes: FEAT-NNN, a later feature, or never>

## 3. Actors and flow

### Actors

- **<Actor>:** <what they may do and see; what they may not>

### Preconditions

- <condition true before the main flow starts>

### Main flow

1. <actor action> → <observable response>
2. <…>

## 4. Business rules

- **BR-001:** <one domain policy, stated as a rule of the domain>. _(Source: <REQ-, INV-, confirmed decision, law, ADR->)_

## 5. Functional requirements

- **FR-001:** <Subject> MUST <one observable obligation> when <condition>. _(Source: <REQ-NNN | BR-NNN | decision | external contract>)_

## 6. State transitions

<Entity: <name>. States: <list>. Or "None: <reason>".>

| From | Event | Guard | Outcome | Observable effect |
|---|---|---|---|---|
| <state> | <event> | <condition> | Accepted → <state> | <effect> |
| <state> | <event> | <failed condition> | Rejected, stays <state> | <what the actor observes; what is unchanged> |

- **Unlisted combinations:** <behavior>
- **Duplicate event:** <behavior>
- **Concurrent events:** <behavior>

## 7. Quality requirements

### NFR-001: <criterion name>

<Subject> MUST <measurable target> under <conditions>.

- **Source:** <QR-, law, project target>
- **Assessed by:** <measurement, inspection or analysis>

## 8. Constraints

- **<Constraint>:** <imposed restriction>. _(Source: <law, provider contract and version, ADR>)_

## 9. Acceptance criteria

<!-- One gherkin block. Tags directly above each Scenario: @AC-NNN, at least one @FR-/@BR-, and layer tags @api @data @ui as applicable. See references/acceptance-criteria.md. -->

```gherkin
Feature: <Feature name>

  @AC-001 @FR-001 @api @ui
  Scenario: <happy path>
    Given <starting state>
    When <one event>
    Then <observable outcome>

  Rule: BR-001 <rule name>

    @AC-002 @BR-001 @api @data
    Scenario: <rule rejects something>
      Given <starting state>
      When <event that violates the rule>
      Then <refusal, named as the actor sees it>
      And <what is unchanged>
```

## 10. Open decisions

<!-- OD-NN: question. Options. Recommendation and the cost of declining. Blocking: yes/no. Or "None". -->

None.

## 11. Specification set

| Step | Applicability | Basis | Artifact |
|---|---|---|---|
| api | Required | <e.g. AC-001, AC-002 are @api> | [api.md](api.md) |
| data | Required | <AC-002 is @data> | [data-impact.md](data-impact.md) |
| ui | Required | <AC-001 is @ui> | [ui.md](ui.md) |
