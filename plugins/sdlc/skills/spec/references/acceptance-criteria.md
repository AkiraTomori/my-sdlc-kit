# Acceptance Criteria Guide

How to write the scenarios in `spec.md` §9. They are read by people approving behavior, by the api/data/ui steps that must cover them, and later by tests that cite their IDs.

## 1. Syntax the workflow relies on

Write all scenarios in **one** `gherkin` code block in §9. Put the tags on the line directly above each `Scenario:` or `Scenario Outline:`:

```gherkin
Feature: Reset password by email

  Background:
    Given a registered account "an@example.com" with status "active"

  Rule: BR-001 A reset link is valid for 30 minutes and only once

    @AC-001 @FR-001 @BR-001 @api @ui
    Scenario: Request a reset link for an active account
      Given the visitor is on the sign-in screen
      When they request a password reset for "an@example.com"
      Then they see that a reset email is on its way
      And one reset email is sent to "an@example.com"

    @AC-002 @FR-003 @BR-001 @api @data
    Scenario: A used link cannot be used again
      Given the account has set a new password with reset link "L1"
      When the link "L1" is opened again
      Then the reset is refused as "link already used"
      And the account's password is unchanged
```

Tag rules (the validator checks them):

- Exactly one `@AC-NNN` per scenario. It is never reused, even after the scenario is withdrawn.
- At least one `@FR-NNN` or `@BR-NNN`: the requirement this scenario proves.
- Layer tags `@api`, `@data`, `@ui` as decided in [behavior §4 step 12](behavior.md#4-procedure).
- `@acceptance` on the one to three scenarios that prove the whole feature end to end through the product's real entry point: the catalog's `Demonstration:` and its main refusal. An Approved spec has at least one; `acceptance.md` §2 must show a passing feature-level check for each. Nothing else in lower case.
- A withdrawn scenario keeps its tag line and gets `@withdrawn`; its body is replaced by a comment with the date and reason.

## 2. Writing good scenarios

1. **One behavior per scenario.** If the `Then` needs "and also, separately…", split it.
2. **Observable outcomes only.** `Then` states what an actor or an external system can observe: a message, a delivered email, a record visible to another actor, a refused action. Never internal calls, logs or column values.
3. **Domain language, no implementation.** "requests a password reset", not "POSTs /auth/reset". "is refused as 'link already used'", not "gets 409". The api step maps outcomes to status codes.
4. **Concrete examples.** Real-looking values ("an@example.com", "31 minutes later") beat placeholders ("a valid email"). Use `Scenario Outline` with an `Examples` table for boundaries.
5. **State what does not change.** Every refusal scenario ends with what stays the same ("And the account's password is unchanged"). Rejections that leave partial state are the most common bug a spec can prevent.
6. **Given sets state, When is one event.** Several actions in `When` mean the scenario tests a flow; split it or move setup to `Given`.
7. **Group by rule.** Put scenarios under `Rule: BR-NNN <name>` when they illustrate that rule. Scenarios that prove an FR without a business rule stay at feature level.

## 3. Coverage checklist

For each kind of obligation, write at least these scenarios:

| Obligation | Required scenarios |
|---|---|
| Main flow | the happy path, end to end through the actor's real entry point |
| Business rule | one that satisfies it and, where possible, one that violates it |
| Permission | each actor who may, and at least one who may not (denial, nothing revealed) |
| Limit or range | at the limit, just past it, and the empty or zero case where meaningful |
| State transition | each accepted transition and each rejected one, with "unchanged" assertions |
| Duplicate or concurrent event | the second identical request, and two competing requests, when the domain allows them |
| External dependency | the dependency failing or timing out, and what the actor sees |
| Quality requirement | a scenario only when it is observable functionally (e.g. "is told to retry later"); measured targets stay in §7 |

## 4. Smells

- A scenario that needs a code comment to be understood.
- `Then` that only repeats `When` ("When they save, Then it is saved").
- Words such as "correctly", "properly", "should work", "appropriate".
- Steps that name a screen element ("clicks the blue button") instead of an intent ("confirms the change").
- More than about eight steps in one scenario.
