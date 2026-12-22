---
name: code-review
description: Review a code change, design or spec artifact against the approved spec set (spec.md acceptance criteria and rules, api.md and the contract, data-impact.md, ui.md) and design, building a requirement matrix with evidence, then checking correctness, security, data, tests and conventions; read-only.
argument-hint: "[branch, PR, range or document]"
allowed-tools: Read, Glob, Grep
disallowed-tools: Edit, Write, NotebookEdit
context: fork
agent: Explore
background: false
---

# Code Review

**Invocation scope:** $ARGUMENTS. If absent, use only the explicitly requested task; ask when a material boundary is unclear.

In the workflow this skill runs as `/sdlc:plan <FEAT> review` (design review) and `/sdlc:review <ID> assess` (code review); it can also be called directly as `/sdlc:code-review <change>`.

The approved spec set is the yardstick. A review answers, with evidence: **does this change do exactly what was approved, prove it with tests, and do nothing it should not?** Reviewer taste is not a finding.

## 1. Fix the scope and sources

1. Read the project's `AGENTS.md` and the scoped `AGENTS.md` of touched folders (Explore forks do not preload them).
2. Identify the change: base and head, and the lane. This skill has no shell: the caller passes the full diff as a file (`.sdlc/review/<ID>.diff`) with both SHAs. Without it, ask for it; never review from the changed files' current text alone, because deletions are invisible there.
3. Collect the **sources of truth** for the change, in the authority order of the project's *Project settings*: `spec.md`, `api.md` and the contract, `data-impact.md`, `ui.md`, the approved `design.md` (§2 is the scope boundary, §10 the test budget), ADRs, `docs/conventions/*.md`, `test-strategy.md`. Lane A: the PR's stated intent and the existing behavior.
4. A source that is Draft, missing or contradicts another: stop that part of the review and report it (naming both sources). Never invent the missing requirement.

## 2. Spec compliance (always first)

Follow [spec-compliance.md](references/spec-compliance.md):

1. **Requirement matrix.** Every AC, FR and BR in `design.md` §2 scope → status (*Implemented*, *Partial*, *Missing*, *Incorrect*, *Not verifiable*) → code evidence (`path:line`) → test evidence (the test that proves it, at the planned level).
2. **Layer conformance** for each layer the change touches: API (operations, status codes, error types, auth, schemas vs contract and `api.md`), data (structures, constraints, concurrency mechanisms, migration intent vs `data-impact.md`), UI (screens, every state, copy keys, tokens, accessibility vs `ui.md` and `docs/ui/`).
3. **Scope.** Behavior beyond `design.md` §2 or the ACs is listed; it is a finding when it contradicts a non-goal or adds unapproved surface (endpoint, field, screen, dependency).

## 3. Engineering axes

Then apply [axes.md](references/axes.md) to the diff, one axis at a time over the **whole** diff rather than all axes in one reading: correctness, security and privacy, data integrity and concurrency, tests (missing, redundant, weak), maintainability and reuse (duplicated helpers, ignored existing code, unreadable code), conventions (`CV-` rules), performance where a `QR-` or `QS-` applies, compatibility and operability. Do not report what CI checks deterministically (format, lint, types, generated-file drift).

- **Security** follows [security-review](../security-review/SKILL.md) whenever the range touches a boundary it names.
- **UI** needs rendered evidence from [browser-check](../browser-check/SKILL.md), supplied by the caller. Judge whether it covers the changed states; do not replace it with reading the code.
- **Coverage.** Account for every axis: `spec`, `correctness`, `security`, `data`, `tests`, `maintainability`, `compatibility`, `performance`, `ui`. Each is *checked*, with what was inspected, or *not applicable*, with the reason. Every changed file was read under at least one axis; name any that was not.

### Second pass

Before reporting, go back over the result as someone trying to prove it wrong:

1. **Each Blocker and Should fix:** re-read the cited lines and their callers and look for the guard, test or decision that would make the finding false. Drop it, or write in *Verified* what confirmed it.
2. **Each *Implemented* row:** name the change to the code that would turn its test red. If there is none, the row is *Partial*.
3. **What is absent:** the refusal nobody tested, the caller of a changed function that was not updated, the state `ui.md` names and the diff does not. First passes miss omissions most often.

## 4. Findings and result

Write findings with [findings.md](references/findings.md): class (**Blocker**, **Should fix**, **Deferred**, or the project's classes), the source it violates, `path:line` evidence, impact, and the smallest correction. Separate confirmed findings from questions. Then return:

- the requirement matrix and conformance tables;
- the review coverage table;
- the findings, Blockers first;
- what could not be verified and why;
- **the reviewed SHA and the base SHA, in full** (or "unknown"): the parent step writes them into the review record;
- a verdict: *ready for PR* (no Blocker, and every Should fix is resolved or the owner deferred it), or *changes required*. While a Should fix waits for the owner's decision, the verdict is *changes required*.

## Other review kinds

- **Design review** (scope is `design.md`): every AC in scope is mapped and testable; the test budget follows `test-strategy.md`; the design links and does not restate the spec set; data integrity, ownership, concurrency, failures and contracts are handled; no conflict with an ADR; slice size. State the review round; a third round suggests discussing a split with the owner.
- **Spec artifact review** (scope is `spec.md`, `api.md`, `data-impact.md` or `ui.md`): run that step's self-check from the spec skill and report each item; run `check-spec.mjs` output if the parent provides it.
- **Delta review** (scope `<reviewed-sha>..HEAD`): those commits, whether they change any row of the previous matrix, and the outcome of **every** Blocker and Should fix of the previous record (*fixed*, *deferred*, *still open*), checked in the code rather than taken from the commit message.

**Handoff:** When a useful next step exists, suggest at most one matching skill with its concrete scope; in a host supporting namespaced plugin slash commands, show the exact command. Never auto-run the next skill or infer permission to merge, deploy or change persistent data.
