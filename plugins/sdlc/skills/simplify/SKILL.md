---
name: simplify
description: Make recently written or touched code easier to read and change without changing behavior, one small verified step at a time with tests green before and after; use after a slice is green, before review, or when asked to simplify specific code.
argument-hint: "[paths-or-diff-range]"
---

# Simplify

**Invocation scope:** $ARGUMENTS. If absent, the code touched by the current change (`git diff <base>...HEAD`).

A simplification changes how code reads, never what it does. Results, public interfaces, error types, side effects and their order, and timing that callers rely on stay the same.

## 1. Preconditions

- [ ] The tests that cover the touched behavior exist and pass. If they do not, stop: simplifying without a safety net is not this skill. Report the gap.
- [ ] The scope is the touched code. Anything wider is a suggestion in the report, not an edit.

## 2. Look for signals

| Signal | Candidate change | Check first |
|---|---|---|
| Deep nesting, repeated conditions | Guard clauses, a named predicate | Condition order and short-circuiting stay the same |
| A function doing several things | Extract a well-named function | The parts have names of their own; shared state is not hidden |
| Dense expression, nested ternary | Named intermediate value, explicit branches | Lazy evaluation and defaults unchanged |
| Duplicated **rule** in two places | One shared function | They change together for the same reason |
| Wrapper, layer or option nothing needs | Inline or remove | No caller, test seam or public API depends on it |
| Vague or misleading name | Rename (owned uses only) | Public and exported names are contracts |
| Comment explaining what the code does | Clearer code, delete the comment | Keep comments that explain why |
| Dead code, unused import or parameter | Remove | Dynamic use, reflection, registration, public API |
| Code that re-implements an existing helper | Use the helper ([reuse-first](../clean-code/references/reuse-first.md)) | Same semantics, including edge cases |

## 3. Apply

1. One change at a time.
2. Run the focused tests for the touched code (and typecheck/lint if types or imports changed) after each change.
3. Red after a change: undo **that** change only and try a smaller one or leave it.
4. Never edit a test's expectations to make a simplification pass.

## 4. Report

List each simplification (what, why it reads better), the checks run before and after, and larger improvements outside the touched code as suggestions. No report file.

**Handoff:** When a useful next step exists, suggest at most one matching skill with its concrete scope; in a host supporting namespaced plugin slash commands, show the exact command. Never auto-run the next skill or infer permission to merge, deploy or change persistent data.
