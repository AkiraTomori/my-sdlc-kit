# Findings

## Format

```markdown
### B1 — Blocker — FR-002 not met: unknown email returns 404

- **Source:** spec.md FR-002 "MUST give the same response whether or not the email belongs to an account"
- **Evidence:** `src/reset/request.ts:22` returns `404 member-not-found` when no member matches
- **Verified:** second pass followed both branches from the route; no later handler rewrites the status
- **Impact:** lets anyone test which emails have accounts (account enumeration)
- **Correction:** return 202 in both cases; send the email only when a member exists
- **Test:** add "same response for unknown email (FR-002)" to `password-reset.spec.ts`
```

Number findings per class: `B1…` Blockers, `S1…` Should fix, `D1…` Deferred. Order by impact within a class.

## Classes (from [Lanes and Stages §5](../../../references/lanes-and-stages.md#5-finding-classes); project classes win when *Project settings* renames them)

| Class | Use for | Before merge |
|---|---|---|
| **Blocker** | Requirement *Missing* or *Incorrect*; data loss or integrity risk; security or ownership hole; violated invariant or non-goal; approved decision not implemented; contract broken | fixed |
| **Should fix** | Requirement *Partial* with limited impact; missing or weak test for an implemented requirement; duplicated code where an existing helper fits; convention violation with real cost | fixed, unless the owner defers it in the PR |
| **Deferred** | Real but accepted as later work, with a reason | listed in the PR; issue when authorized |

## Rules

- Every finding cites a **source** (an ID, a contract operation, an ADR, a `CV-` rule, a test-strategy section) or a concrete defect with a reproduction idea. "I would have done it differently" is not a finding.
- Evidence is `path:line` from the reviewed SHA.
- **Verified** says how the second pass confirmed the finding: reproduced, traced, or what was searched. `check-evidence.mjs` rejects a finding without *Source*, *Evidence* and *Verified*.
- The correction is the smallest change that resolves it, not a redesign.
- A question (ambiguous source, missing context) is listed separately under **Questions**, not as a finding.
- No praise padding and no restating the diff.

## Result block

```markdown
Reviewed: <base>..<head> at <SHA | unknown> — lane B, FEAT-003 slice "complete password reset"
Sources: spec.md (Approved 2026-12-01), api.md (…), data-impact.md (…), ui.md (…), design.md (APPROVED 2026-12-05)
Matrix: 9 Implemented, 1 Partial, 0 Missing, 1 Incorrect, 1 Not verifiable
Findings: 1 Blocker, 2 Should fix, 0 Deferred
Not verified: QR-01 latency (needs the performance check CHK-002)
Coverage: 7 axes checked; not applicable: compatibility, performance
Verdict: changes required
```
