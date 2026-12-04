<!--
Template for docs/product/PRD.md. Written by /sdlc:product prd.
Replace every <...>. Keep all 15 section numbers; a section that does not apply holds one sentence saying why
(unknown is not "does not apply"). The validator reads the Status line, every "### <ID>:" / "#### <ID>:" heading
and the "- **Field:** value" lines under it. Remove these comments.
-->
# PRD: <Product name>

> **Status:** Draft
> **Owner:** <person or role>
> **Direction:** [proposal.md](proposal.md), <OPT-NN>

## 1. Summary

<Problem, users, chosen direction and expected value, in one paragraph.>

## 2. Problem

<Current situation, who is affected, the consequence, why now. Evidence with sources; beliefs as A- entries.>

## 3. Goals

### G-01: <outcome>

- **For:** <users or the business>
- **Why:** <link to the problem>

## 4. Users

### <Role>

- **Context and need:** <…>
- **Access:** <what they may and may not do>

## 5. User journeys

### UJ-01: <journey name>

- **Actor:** <role from §4>
- **Supports:** G-01
- **Trigger:** <event and precondition>
- **Main flow:** <1. … 2. … 3. …>
- **Success outcome:** <observable end state>
- **Failure or recovery:** <what can go wrong that the user notices, and what they can do>

## 6. Scope

### In scope

- <capability and boundary for this release>

### Out of scope

- <excluded need> → <later release | never>

## 7. Functional requirements

### <Capability area>

#### REQ-001: <short name>

<Subject> MUST <one observable obligation> when <condition>.

- **Supports:** UJ-01
- **Verification basis:** <observable outcome>

## 8. Quality requirements

### QR-01: <quality>

<Subject> MUST <measurable target, unit, population, conditions, window>.

- **Supports:** <G-, UJ- or CON->
- **Verification basis:** <measurement, test, inspection or analysis>

## 9. Constraints

### CON-01: <name>

<The imposed limit.>

- **Type:** <legal | budget | timeline | organisational | technical mandate>
- **Authority:** <who or what imposes it, and why>

## 10. Data overview

### <Business concept>

<Meaning, relationships, who owns it, sensitivity, retention. No tables or fields.>

## 11. Success metrics

### SC-01: <measure>

- **Measures:** G-01
- **Baseline:** <measured value and source | no baseline: collection plan>
- **Target:** <value set by the owner>
- **Population:** <who or what is counted>
- **Method:** <data source and calculation>
- **Window:** <period and start condition>

## 12. Assumptions

### A-01: <assumption>

- **If false:** <impact>
- **Owner:** <role>
- **Validate by:** <method and decision point>

## 13. Dependencies

### DEP-01: <system, team or service>

- **Needed for:** <capability>
- **Owner:** <party>
- **Readiness:** <condition and timing>
- **If unavailable:** <impact and response>

## 14. Glossary

- **MUST / SHOULD / MAY:** as defined in RFC 2119 and RFC 8174, upper case only.
- **<Term>:** <one meaning used throughout>

## 15. Open decisions

None.
