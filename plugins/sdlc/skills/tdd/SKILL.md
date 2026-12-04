---
name: tdd
description: Drive a change test-first from a written test plan, deriving cases from the approved acceptance criteria and design test budget with test-design techniques, then running one Red-Green-Refactor cycle per planned item and checking the tests would catch realistic mistakes; use when implementing a feature, fixing a bug or changing behavior.
argument-hint: "[approved-behavior]"
---

# TDD

**Invocation scope:** $ARGUMENTS. If absent, use only the explicitly requested task; ask when a material boundary is unclear.

**No production code before a test plan.** The plan says which behaviors will be proven, by which tests, at which level, in which order, and why each test is worth having. Then each item goes through Red → Green → Refactor, one at a time.

## Phase 0 — Discover

1. Find the test framework, test locations, naming style, and the commands for a **focused run** (one test or file) and the **final gate**. Use project scripts; do not guess defaults.
2. Read the expected behavior: the ACs in scope (`spec.md` §9), `design.md` §10 test budget, `test-strategy.md` (layers, what deserves a test, reuse rules). For a bug: the report and the expected behavior.
3. Find the **seam**: the public boundary where the behavior is observable (HTTP route, service method, component, CLI). Tests talk to the seam, not to internals.
4. Run the relevant existing tests once and record pre-existing failures. Do not fix them silently.

## Phase 1 — Test plan (before any production code)

Write the plan with [test-plan.md](references/test-plan.md), deriving cases with [test-design-techniques.md](references/test-design-techniques.md):

1. **Derive candidates** from each AC and rule: the happy path, each refusal, boundaries of every limit, each state transition (accepted and rejected), duplicates and concurrency where the spec names them, dependency failures, and regressions of existing behavior the change could break.
2. **Keep only tests that pay.** For each candidate, name the realistic wrong change that would make it fail. No such change → drop it. Framework behavior, getters and trivial mapping are not tested.
3. **Choose the lowest level** that can observe the behavior (`test-strategy.md` §2). A behavior at two levels needs a reason for the second.
4. **Reuse first.** For each item name the existing test file, table or fixture it extends, or "new" with a reason (`test-strategy.md` §3).
5. **Order**: characterization tests of existing behavior first; then from the simplest case through the seam to the more complex ones.
6. **Mark gaps**: an expected value that cannot be derived from an approved source is `needs-confirmation` with a question; a behavior that cannot be tested at any applicable level goes to *Not tested* with a reason.

Present the plan. Within an approved design it needs no new approval unless it differs from `design.md` §10; then state the difference. Lane A: a short plan in the response is enough.

## Phase 2 — RED

1. Take the next item. Write **one** test for **one** behavior, following [writing-good-tests.md](references/writing-good-tests.md). Rows of one table-driven test are separate items.
2. Run the focused run. Valid RED: the test ran and failed on its **assertion**, with a message that shows the behavior is missing. A compile, import or setup error is not RED; fix it and run again.
3. A test that passes at once: either the behavior already exists (record it honestly as such) or the test does not exercise what it claims (fix the test). Never break working code to manufacture RED.

## Phase 3 — GREEN

1. Write the minimal code that passes: obvious implementation when it is obvious; otherwise fake it, then triangulate with the next item.
2. Fix the code, not the test. If the test is wrong, go back to RED with a corrected test from an approved source.
3. Run the focused run, then the tests in the same module. No new failures, warnings or errors.

## Phase 4 — REFACTOR

On green only. Review the code and tests touched in this cycle for naming, duplication of rules, long functions, deep nesting, leftover stubs and convention drift ([clean-code](../clean-code/SKILL.md) readability). Apply small behavior-preserving steps, running the focused tests after each; undo a step that turns red. Record `refactor: <what>` or `refactor: none needed`. Larger improvements become suggestions.

## Phase 5 — Close

1. Repeat Phases 2–4 until the plan is done. New behavior found on the way is added to the plan with its source; a changed expectation goes back to the owner.
2. **Sensitivity review.** For each important behavior, name a realistic mutation (off-by-one at a limit, a missing permission check, a swapped condition, a skipped write) and the test that catches it. Use a mutation tool when the project has one; otherwise label this as reasoning.
3. Run the final gate once and report with the summary format in [test-plan.md](references/test-plan.md#summary).

## Variant: bug fix

1. Change no code first. Reproduce the bug with a test at the lowest level that can show it; it must fail **with the reported symptom**.
2. Add characterization tests for nearby behavior the fix could break, if none exist.
3. Fix the root cause minimally; run the reproduction, then the module, then the gate. Name the test after the bug so it stays as a regression test. Hard to reproduce → [diagnose](../diagnose/SKILL.md) first.

## Never

- Weaken, skip or delete a test to reach green, or move a critical test to nightly for speed.
- Assert on private helpers, call counts or internal structure unless that structure is the invariant.
- Write tests for features that are not in scope.

**Handoff:** When a useful next step exists, suggest at most one matching skill with its concrete scope; in a host supporting namespaced plugin slash commands, show the exact command. Never auto-run the next skill or infer permission to merge, deploy or change persistent data.
