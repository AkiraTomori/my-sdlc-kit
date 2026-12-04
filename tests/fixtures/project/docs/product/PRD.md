# PRD: Notes

> **Status:** Approved 2026-11-21 (owner)
> **Owner:** owner
> **Direction:** [proposal.md](proposal.md), OPT-01

## 3. Goals

### G-01: Students find a past note quickly

- **For:** students

## 5. User journeys

### UJ-01: Find a note

- **Actor:** student
- **Supports:** G-01
- **Trigger:** needs an old note

## 7. Functional requirements

### Notes

#### REQ-001: Write notes

A signed-in student MUST be able to create and edit their own notes.

- **Supports:** UJ-01
- **Verification basis:** a created note is visible to its author

#### REQ-002: Search notes

A signed-in student MUST be able to search their own notes by text.

- **Supports:** UJ-01
- **Verification basis:** a matching note appears in results

## 8. Quality requirements

### QR-01: Search latency

Search MUST return results within 1 s at p95 for 100 concurrent students over 15 minutes.

- **Supports:** G-01
- **Verification basis:** load test

## 9. Constraints

### CON-01: One developer

- **Type:** organisational
- **Authority:** owner

## 11. Success metrics

### SC-01: Time to find a note

- **Measures:** G-01
- **Baseline:** no baseline: measure in the first month
- **Target:** median under 20 s
- **Population:** active students
- **Method:** client timing from search to open
- **Window:** first 30 days after release

## 12. Assumptions

### A-01: Students search notes weekly

- **If false:** lower value of search
- **Owner:** owner
- **Validate by:** analytics after one month
