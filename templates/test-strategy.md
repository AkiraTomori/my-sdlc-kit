# <Project name> — Test strategy

> **Status:** Draft
> **Owner:** <person or role>

<!-- Copy to where the project keeps its conventions, then replace <...>. This file decides which tests to write, at which layer and when to run them.
     Mechanics (harness, tooling) belong in each part's conventions. Do not write measurements or results of individual runs here.
     §8 is filled by /sdlc:architect tests; the Status line is set when the owner approves it. -->

The goal is a compact, high-signal suite, not a high test count. Test minimisation and test reuse are engineering objectives like any other.

## 1. What deserves a test

In priority order:
1. Critical user-visible behavior (the slice gate and the acceptance criteria).
2. Data integrity and persistence: nothing lost, nothing written on refusal.
3. Authorization and ownership.
4. Security and information leakage.
5. Architectural and contract invariants.
6. Important failure and recovery paths (conflict, stale data, restore).
7. Concurrency-sensitive behavior (two real connections where the design names a race).
8. Regressions of defects actually found (a review finding or issue becomes one test).

These do **not** justify a new test on their own: a requirement has another sentence; a function has another branch that an existing test already exercises; a feature reuses an existing pattern; a test can be generated without weighing its value; an input can be varied trivially.

Tests follow behavioral boundaries and failure modes, not the number of requirements, functions or branches. No assertions on private helpers, call counts or internal structure, unless that structure *is* the invariant.

## 2. Layers and duplication

| Layer | Use for | Avoid |
|---|---|---|
| Unit | Rules with many cases and no I/O | Mirroring every line; testing what the type checker already rejects |
| API integration | Persistence, ownership, versions, idempotency, concurrency, errors, on a real database | Re-asserting shared mechanics per route beyond wiring |
| Component | Screen states (loading, empty, error, read-only, conflict), what is sent, focus, accessibility | Replaying the gate journey with mocks |
| Gate E2E (PR CI) | The slice's main journey, end to end on the real build | Every branch already proven at a lower layer |
| Nightly | Expensive or repeated scenarios, broad regression, stress | Moving a critical test here to make PRs faster |

**Rule:** cover a behavior at the lowest layer that can observe it. Add a higher layer only for what it adds (real wiring, a real browser, several processes). A behavior proven at three layers needs a reason for each.

## 3. Reuse first

Before creating a test file, fixture, helper, factory, setup or E2E step:
1. Search the suite for the behavior (criterion ID, route name, error code) and for similar setup: `<grep command>`.
2. Use the existing harnesses and helpers: `<list them>`.
3. Prefer, in order: an assertion in a test of the same behavior; a row in a table-driven test; a test in the natural existing file; a new file only when nothing else expresses it clearly.
4. Parameterise when cases differ only in input and expected output and stay readable.

Avoid helpers that save only a few lines, generic fixtures that hide intent, and helpers copied between workspaces.

## 4. Shared mechanics

Cross-cutting mechanics (e.g. authentication, idempotency, version checks, pagination, error envelopes) are proven once in shared tests. Per module, test only the **wiring**, preferably one table-driven test per concern across the write routes (unknown ref → nothing written; stale version → nothing written). Behavior specific to one route still gets its own named test.

## 5. Test budget in the design (§10)

Each row of the §10 table states: the behavior (ID), the layer, the **existing test to extend** or "new", and the gate step for E2E.

Below the table, name every expansion that needs a reason: a new test file or helper; an E2E step outside the gate; more than one layer for the same row; a test expected to be slow or to loop (nightly candidate).

There is no numeric cap. A new test must show an incremental benefit under §1. Design review checks the budget like any other part of the design.

## 6. TDD loop (each step of design §11)

- **A. Behavior:** name the smallest observable behavior or invariant.
- **B. Locate:** search existing tests, fixtures and helpers (§3).
- **C. Select:** the smallest effective test. The failing test may be a new assertion or case in an existing test; it need not be a new test.
- **D. Implement:** the smallest change inside the approved scope.
- **E. Run targeted:** run the file or project, not the suite.
- **F. Consolidate:** is the new test necessary, is it redundant, can it join an existing table or test, does it reuse fixtures, does it repeat setup? Remove or merge what fails.

## 7. When to run what

| Moment | Run | Do not |
|---|---|---|
| Inner loop | The affected file or project; typecheck/lint when types or imports change | Run the whole suite after a small change; run two test processes at once |
| Fixing a test failure | The failing test, then its file | Re-run unrelated suites |
| Final gate | `<verify command>` once; record HEAD, result, duration | Skip a mandatory check |
| After the gate | Focused tests for each later change; verify again only if shared code or several modules changed | — |
| Review, delta review, PR | Nothing new if HEAD equals the verified SHA or only docs changed: reuse the evidence and cite the SHA | Re-run the full suite just because a new stage started |

## 8. Risk and check catalogue

<!-- Filled by /sdlc:architect tests. One row per check. Every QS- and FF- from the system design maps to a check.
Risk and source cites at least one ID (UJ-, REQ-, QR-, INV-, DRV-, QS-, FF-). Runs: one or more of local, PR, post-merge,
nightly, release, manual. Location: where the check's tests live (folder or file pattern) or, for a manual check, the
procedure and "verifier: <role>". Every layer that runs on PR or post-merge has a Scaffold obligations row. -->

| Check | Risk and source | Layer | Boundary exercised | Pass criterion | Runs | Tool | Location |
|---|---|---|---|---|---|---|---|
| CHK-001 | <member data isolation, INV-03, DRV-02> | API integration | <HTTP API + real database> | <a member never reads another member's notes> | PR | <…> | <`apps/api/test/integration/`> |
| CHK-002 | <search latency, QS-01> | performance | <deployed staging build> | <p95 ≤ 1 s at 200 concurrent users for 15 min> | nightly | <…> | <`perf/`> |
| CHK-003 | <screen-reader flow of sign-up, UJ-01> | manual | <staging, real browser> | <every step announced; no trap> | release | <checklist> | <`docs/checks/a11y.md`; verifier: <role>> |

### Scaffold obligations

| Layer | What scaffold sets up | Proof required |
|---|---|---|
| <API integration> | <test database, reset between tests> | <a test is discovered; a deliberate failing assertion fails the run; restoring it passes> |

### Test data and isolation

<!-- One row per scaffold obligation layer: what data the tests use, which dependencies are real and which are
substituted (and what a substitute cannot prove), and how runs are kept apart and reset. Scaffold's services and tests
steps build exactly this. -->

| Layer | Fixtures and data | Real or substituted dependencies | Isolation and reset |
|---|---|---|---|
| <API integration> | <factories per test; no shared seed> | <real PostgreSQL 17; mail is a local catcher (proves sending, not delivery)> | <one database per worker, truncated between tests> |
