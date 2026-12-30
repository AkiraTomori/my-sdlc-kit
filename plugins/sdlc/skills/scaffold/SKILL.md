---
name: scaffold
description: Turn the approved blueprint into a runnable, tested and CI-enforced codebase foundation in three gated steps (runtime, tests, ci), recording verified commands, test harnesses, required CI checks and proof that CI fails on a deliberate failure in docs/environment.md; use only when the owner invokes a scaffold step.
argument-hint: "<runtime|tests|ci>"
disable-model-invocation: true
---

# Scaffold

**Invocation:** $ARGUMENTS

Make the blueprint real before the first feature: a codebase that builds and runs, a test harness for every layer the test strategy names, and CI that the default branch actually requires. Until this phase is approved, the `CHK-` checks of the test strategy exist only on paper. The record of what was verified is `docs/environment.md` ([template](assets/environment-template.md)).

Read these shared rules first. They are part of every step:

- [Workflow Control](../../references/workflow-control.md): invocation, step contract, gate, exit report, amendments.
- [Artifact Layout](../../references/artifact-layout.md): where each file lives.
- The project's `AGENTS.md`, `docs/architecture/` (system design, tech stack, ADRs), `docs/conventions/` (conventions and the test strategy).

## Steps

| Invocation | Produces | Requires | Procedure |
|---|---|---|---|
| `/sdlc:scaffold runtime` | the codebase layout, runtime and dev/test services; `environment.md` §1–§3 | blueprint **Approved** (`check-foundation.mjs --complete` passes) | [runtime.md](references/runtime.md) |
| `/sdlc:scaffold tests` | a harness per scaffold obligation, each proven; `environment.md` §2 test rows, §4 | `runtime` confirmed by the owner | [tests.md](references/tests.md) |
| `/sdlc:scaffold ci` | CI workflows, required checks, the enforcement proof; `environment.md` §5–§6; the owner approves the whole environment | `tests` confirmed by the owner | [ci.md](references/ci.md) |

Order is fixed and every step applies. On an existing codebase the steps **inspect and record** what already works and change only the gaps; the proof is still required.

## Rules for every step

1. **One branch, one PR.** All scaffold work happens on `chore/scaffold` (reuse it when it exists). The PR is opened as a draft at the `ci` step and merged by the owner after the final gate. Nothing is committed to the default branch.
2. **Only what the blueprint decided.** Every tool, version, folder and service comes from `tech-stack.md`, `system-design.md`, the conventions or the test strategy. A new choice is an amendment to those documents, made on `chore/scaffold` and named at the gate ([Workflow Control §7](../../references/workflow-control.md#7-amending-an-approved-artifact)).
3. **Verified, not written.** A command goes into `environment.md` only after it ran on a clean checkout, with the SHA and the result. A harness counts only after its proof: discovered, a deliberate failing assertion fails the run, restoring it passes. A syntax error, a skipped job or a missing service is not a deliberate failure.
4. **No product behavior.** Scaffold adds the smallest code that proves the runtime and harnesses work (a health endpoint, a smoke test). Feature behavior waits for its spec and design.
5. **Separate approvals.** Installing dependencies, starting local services and committing on `chore/scaffold` follow `AGENTS.md`. Creating external resources (repositories, cloud services, paid accounts, secrets), pushing, changing repository rules and merging each need the owner's explicit approval.
6. **Validate before the gate.** Run `node <plugin>/scripts/check-foundation.mjs <project-root>` and report its real output.

## Capability skills used by the steps

| Step | Main method | Load when needed |
|---|---|---|
| runtime | [clean-code](../clean-code/SKILL.md) §1 (reuse what exists) | [database](../database/SKILL.md) for the schema baseline, [diagnose](../diagnose/SKILL.md) when something will not start |
| tests | [tdd](../tdd/SKILL.md) Phase 0 and its [test design](../tdd/references/test-design-techniques.md) for the smoke tests | [verify](../verify/SKILL.md) for evidence rules |
| ci | [verify](../verify/SKILL.md), [pr](../pr/SKILL.md) for the draft PR | [diagnose](../diagnose/SKILL.md) for a failing runner |

**Handoff:** end with the exit report from [Workflow Control §6](../../references/workflow-control.md#6-exit-report). After `ci` is approved and the owner merged the scaffold PR, `Next` is `/sdlc:spec FEAT-NNN behavior` for the first feature in the catalog order.
