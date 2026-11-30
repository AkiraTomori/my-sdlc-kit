---
name: review
description: Review an actual product or code change against the agreed intent, relevant constraints and available evidence.
argument-hint: "[change-or-PR]"
allowed-tools: Read, Glob, Grep
disallowed-tools: Edit, Write, NotebookEdit
context: fork
agent: Explore
background: false
---

# Review

**Invocation scope:** $ARGUMENTS. If absent, use only the explicitly requested task; ask when a material boundary is unclear.

1. Read the active repository's AGENTS.md and local instructions explicitly (Explore forks do not preload them). Fix the reviewed scope and compare the actual change with the agreed user result.
2. Inspect the actual diff or changed paths against the requested base. Ask the parent for a diff if read-only tools cannot access it. Look for incorrect behavior, missing states, unintended data effects, security/privacy risks and unnecessary complexity.
3. Check only the evidence that actually exists; state missing verification honestly.
4. Classify each concrete finding with the project's classes, or these by default, and show the smallest correction:
   - **Blocker:** wrong behavior, data loss or integrity risk, security or ownership hole, violated invariant, or an approved decision not implemented. Must be fixed before merge.
   - **Should fix:** a real defect or missing test with limited impact. Fixed unless the owner accepts deferring it.
   - **Deferred:** accepted open work, with a reason.
5. Do not report what CI checks deterministically (format, lint, types, generated-file drift).
6. Return a concise decision-ready review with unresolved risks. State the commit SHA reviewed (ask the parent for it), or that it is unknown.

**Design review** (the scope is a design document): check that acceptance criteria are testable, the test budget, conflicts with higher-authority sources (stop and report, naming both), data integrity, ownership, concurrency, failure behavior, contracts, architecture fit and scope creep. State the review round; if this is a third or later round, suggest discussing a split or missing requirements with the owner.

**Code review**: compare against the approved design and acceptance IDs, including missing and redundant tests and deviations from scope.

**Delta review** (the scope is a range such as `<reviewed-sha>..HEAD`): review only those commits and their effect on what was already reviewed.

For a planning-only change, review clarity, duplication and feature classification; do not demand runtime metrics or application tests.

**Handoff:** When a useful next step exists, suggest at most one matching skill with its concrete scope; in a host supporting namespaced plugin slash commands, show the exact command. Never auto-run the next skill or infer permission to merge, deploy or change persistent data.
