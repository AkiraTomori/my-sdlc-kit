---
name: implement
description: Implement an approved slice, bug fix or enabling task in planned, test-first increments that reuse the existing codebase, then simplify and self-check against the spec; use only when the owner asks for code changes or explicitly starts implementation.
argument-hint: "[approved-slice]"
disable-model-invocation: true
---

# Implement

**Invocation scope:** $ARGUMENTS. If absent, use only the explicitly requested task; ask when a material boundary is unclear.

In lane B this skill usually runs step by step through `/sdlc:build <ID> prepare|run|check`; called directly it runs all sections in one go (lane A, or when the owner asks).

Deliver the approved behavior through the layers it needs, with the smallest readable diff that fits the codebase. The steps run in order; each ends with something the owner can see in the response.

## 1. Entry check

- [ ] Implementation was requested. State the lane ([Lanes and Stages §1](../../references/lanes-and-stages.md#1-classify-pick-a-lane)).
- [ ] **Lane B:** `design.md` header records the owner's approval with a date; the feature's spec set passed `/sdlc:spec <FEAT> check`. A proposed design or earlier code is not approval.
- [ ] The scope is `design.md` §2 (lane B) or the owner's request (lane A). Work outside it is a question for the owner, not an addition.
- [ ] Runtime foundations exist. **Lane B:** `docs/environment.md` is on the default branch (the scaffold PR is merged); its §2 commands are the ones to run. Lane A: the app builds and tests run. Never claim a product is ready because documents exist.

## 2. Read

- `design.md` §1–§14, and the spec set it links: `spec.md` (the ACs in scope), `api.md` + contract, `data-impact.md`, `ui.md`.
- `docs/conventions/*.md` rules for the touched paths, `test-strategy.md`, the scoped `AGENTS.md` of every folder you will touch.
- The code and tests named in `design.md` §7, §8, §10, §14.

## 3. Reuse inventory

Apply [clean-code](../clean-code/SKILL.md) §1 ([reuse-first](../clean-code/references/reuse-first.md)) and write the **reuse inventory** before the first edit: each need → reuse, extend or new → the existing code → why. Start from `design.md` §14 and check that the code it names still exists; record the result where [reuse-first §4](../clean-code/references/reuse-first.md#4-recording-it) says.

## 4. Test plan

Run the planning phase of [tdd](../tdd/SKILL.md) and present the **test plan** (test IDs mapped to ACs, level, existing test to extend or new, order) before the first production edit. It must agree with `design.md` §10's test budget; a difference is called out, not silently made. Lane A: a short plan in the response is enough.

## 5. Build in increments

Follow `design.md` §11 order. For each increment:

1. Take the next test-plan items and run the [tdd](../tdd/SKILL.md) cycle: RED (observed for the intended reason) → GREEN (minimal code) → REFACTOR (review, small steps).
2. Write the code per [clean-code](../clean-code/SKILL.md) §2 and the `CV-` rules.
3. Keep layer contracts exact:
   - **API:** operations, status codes and error types exactly as in the contract and `api.md` §3–§4. Generated code comes from the contract; never edit it by hand.
   - **Data:** structures, constraints and concurrency mechanisms as in `data-impact.md` §3–§4. Writing a migration file is part of the slice; **running** it against a database that holds data needs the owner's separate approval.
   - **UI:** screens and every state in `ui.md` §3, copy keys from §6, tokens only from `docs/ui/tokens.css`. Use [frontend-ui-design](../frontend-ui-design/SKILL.md); when the stack uses Tailwind CSS or shadcn/ui, follow [ui-styling](../ui-styling/SKILL.md).
4. End the increment green: focused tests pass, typecheck and lint pass for the touched code.

## 6. Simplify

Run [simplify](../simplify/SKILL.md) over the slice's diff, tests green before and after.

## 7. Self-check against the spec

Before handing over, build the same **requirement matrix** that code review uses ([spec-compliance.md](../code-review/references/spec-compliance.md)): every AC, FR and BR in scope → code location → test that proves it. Every row must be *Implemented* with a test, or explained. Check the API, data and UI conformance tables in the same reference for the layers this slice touched.

## 8. Verify and report

Run the project's final gate once (`/sdlc:verify` rules: record SHA, clean tree, result, duration, counts). Report: delivered behavior by AC, the reuse inventory as built, the test plan as executed, checks with real results, deviations from the design (each with its reason), and open risks. Keep unrelated changes untouched.

Ask before: migrations against existing data, new external resources or dependencies that need an ADR, production writes, destructive actions, broad refactors, merges.

**Handoff:** suggest exactly one next command, normally `/sdlc:review <ID> assess` (lane B) or `/sdlc:review <branch> assess` (lane A). Never auto-run it or infer permission to merge, deploy or change persistent data.
