# Feature Catalog: Notes

> **Status:** Approved 2026-11-22 (owner)
> **Owner:** owner

## 2. Features

### FEAT-001: Write notes

- **Outcome:** a student creates and edits private notes
- **Beneficiary:** student
- **Excludes:** sharing notes with others
- **Demonstration:** a signed-in student creates a note, edits it and sees the change after reloading
- **Covers:** REQ-001, UJ-01
- **Quality:** none
- **Depends on:** none
- **Priority:** P1: G-01

### FEAT-002: Search notes

- **Outcome:** a student finds their notes by text
- **Beneficiary:** student
- **Excludes:** searching other students' notes
- **Demonstration:** a student with 500 notes types a word and sees only their matching notes
- **Covers:** REQ-002, UJ-01
- **Quality:** QR-01: search answers within the PRD latency target
- **Depends on:** FEAT-001: notes must exist to be found
- **Priority:** P1: G-01
