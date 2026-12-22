---
name: product
description: Establish the product baseline in three gated steps (proposal, prd, catalog), producing docs/product/proposal.md, docs/product/PRD.md and docs/features/catalog.md with traceable IDs; use only when the owner invokes a product step.
argument-hint: "<proposal|prd|catalog|check>"
disable-model-invocation: true
---

# Product

**Invocation:** $ARGUMENTS

Decide **what** the product is for and **which features** deliver it, before any architecture or feature specification. Each step produces one artifact, passes its own owner gate and freezes. Nothing here chooses technology.

Read these shared rules first. They are part of every step:

- [Workflow Control](../../references/workflow-control.md): invocation, the six-phase step contract, gate format, exit report, amendments.
- [IDs and Traceability](../../references/ids-and-traceability.md): product-level ID formats and the traceability chain.
- [Artifact Layout](../../references/artifact-layout.md): where each file lives.
- The project's `AGENTS.md`.

## Steps

| Invocation | Produces | Requires (status **Approved**) | Procedure |
|---|---|---|---|
| `/sdlc:product proposal` | `docs/product/proposal.md` | none | [proposal.md](references/proposal.md) |
| `/sdlc:product prd` | `docs/product/PRD.md` | `proposal.md` | [prd.md](references/prd.md) |
| `/sdlc:product catalog` | `docs/features/catalog.md` | `PRD.md` | [catalog.md](references/catalog.md) |
| `/sdlc:product check` | no artifact; consistency report | all three | run `check-foundation.mjs` and review its findings |

Order is fixed: **proposal → prd → catalog**. An amendment returns to the owning step ([Workflow Control §7](../../references/workflow-control.md#7-amending-an-approved-artifact)): for a changed `REQ-` or `UJ-`, list the catalog entries and feature specs that cite it; they keep their status and the owner decides which to amend.

## Capability skills used by the steps

| Step | Main method | Load when needed |
|---|---|---|
| proposal | the option framing and comparison in [proposal.md](references/proposal.md) | [grill](../grill/SKILL.md) to settle the problem and constraints first; [sign-off](../sign-off/SKILL.md) for the final choice |
| prd | [Requirement Writing](references/requirement-writing.md) | [grill](../grill/SKILL.md) for connected open decisions; [domain-modeling](../domain-modeling/SKILL.md) for a term that means two things |
| catalog | the slicing and dependency rules in [catalog.md](references/catalog.md) | [to-tickets](../to-tickets/SKILL.md) only as a reference for vertical slicing; never to create tickets here |

## Rules for every step

1. **One step, one artifact.** Do not draft the PRD while writing the proposal, or features while writing the PRD.
2. **No technology.** Name outcomes, users, rules and constraints. A technology appears only as an imposed constraint (`CON-`) with its authority.
3. **Nothing invented.** No made-up metrics, baselines, user numbers, legal obligations, owners or deadlines. An unknown that matters is an open decision (`OD-`) or an assumption (`A-`) with a validation plan.
4. **Facts from the repository and the owner's material, decisions from the owner.**
5. **Validate before the gate.** Run `node <sdlc-kit>/plugins/sdlc/scripts/check-foundation.mjs <project-root>` and report its real output.
6. **No progress in documents.** Status lines only.

Defining the product does not authorize architecture, code, repositories, services or spending. All three steps commit on the branch `docs/product`; its PR is opened after `catalog` is approved and must be merged before `/sdlc:architect domain` ([Git Publication §1](../../references/git-publication.md#1-branches-and-the-merged-baseline)). Committing and opening the PR follow `AGENTS.md`.

**Handoff:** end with the exit report from [Workflow Control §6](../../references/workflow-control.md#6-exit-report). After `catalog`, `Next` is `/sdlc:architect domain`.
