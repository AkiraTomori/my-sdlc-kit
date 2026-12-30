---
name: architect
description: Turn the approved PRD and feature catalog into a project blueprint in seven gated steps (domain, system, stack, data, ui, conventions, tests) with architectural drivers traced to PRD IDs, ADRs, a compared technology stack, a global UI design system with a browser-checked prototype, conventions and a test strategy; use only when the owner invokes an architect step.
argument-hint: "<domain|system|stack|data|ui|conventions|tests>"
disable-model-invocation: true
---

# Architect

**Invocation:** $ARGUMENTS

Turn the product baseline into technical decisions that every feature will build on. Each decision must point back to something the product needs (`REQ-`, `QR-`, `CON-`, `UJ-`) through an **architectural driver** (`DRV-`), and significant decisions are recorded as **ADRs**. Each step produces its artifact, passes its own owner gate and freezes.

Read these shared rules first. They are part of every step:

- [Workflow Control](../../references/workflow-control.md): invocation, step contract, gate, exit report, amendments.
- [IDs and Traceability](../../references/ids-and-traceability.md): product and architecture IDs.
- [Artifact Layout](../../references/artifact-layout.md): where each file lives.
- [ADR Guide](references/adr-guide.md): when a decision deserves a record and how to write it.
- The project's `AGENTS.md`.

## Steps

| Invocation | Produces | Requires (status **Approved**) | Procedure |
|---|---|---|---|
| `/sdlc:architect domain` | `docs/architecture/domain-model.md` + `docs/architecture/README.md` (blueprint set) | `PRD.md`, `catalog.md` | [domain.md](references/domain.md) |
| `/sdlc:architect system` | `docs/architecture/system-design.md` + ADRs | domain | [system.md](references/system.md) |
| `/sdlc:architect stack` | `docs/architecture/tech-stack.md` + ADRs | domain, system (if Required) | [stack.md](references/stack.md) |
| `/sdlc:architect data` | `docs/architecture/database-design.md` + ADRs | stack | [data.md](references/data.md) |
| `/sdlc:architect ui` | `docs/ui/README.md`, `docs/ui/tokens.css`, `docs/ui/prototype/` | stack (and data if Required) | [ui.md](references/ui.md) |
| `/sdlc:architect conventions` | `docs/conventions/<concern>.md` files | stack and every Required earlier step | [conventions.md](references/conventions.md) |
| `/sdlc:architect tests` | `docs/conventions/test-strategy.md`; final blueprint check | every Required earlier step | [tests.md](references/tests.md) |

Order is fixed. `domain`, `stack`, `conventions` and `tests` always apply. `system`, `data` and `ui` apply as recorded in the **Blueprint set** table that the `domain` step writes in `docs/architecture/README.md`; a *Not applicable* step reports its basis and its `Next` points to the following step.

## Capability skills used by the steps

| Step | Main method | Load when needed |
|---|---|---|
| domain | [domain-modeling](../domain-modeling/SKILL.md) | [grill](../grill/SKILL.md) for open business rules |
| system | [system.md](references/system.md) + [ADR Guide](references/adr-guide.md) | [api-contract-design](../api-contract-design/SKILL.md) for interface style decisions |
| stack | [stack.md](references/stack.md) comparison method | [sign-off](../sign-off/SKILL.md) for a hard choice |
| data | [database](../database/SKILL.md) | [data-impact](../data-impact/SKILL.md) when a store already exists |
| ui | [frontend-ui-design](../frontend-ui-design/SKILL.md), its [state matrix](../frontend-ui-design/references/state-matrix.md) and [accessibility](../frontend-ui-design/references/accessibility.md) references | — |
| conventions | [conventions.md](references/conventions.md) | [api-contract-design](../api-contract-design/SKILL.md) for interface conventions |
| tests | the project's test-strategy template, extended by [tests.md](references/tests.md) | [tdd](../tdd/SKILL.md) for test-design techniques |

## Rules for every step

1. **Trace every decision.** A choice that no `DRV-`, `REQ-`, `QR-` or `CON-` needs is not made. A driver that no decision addresses is a gap.
2. **Compare before choosing.** Every consequential choice compares at least two viable options, or states why only one survives the hard constraints.
3. **Facts are checked.** Versions, support windows, licences and limits of a technology are looked up when a tool for it exists, with the date checked; otherwise they are marked *unverified* and cannot decide a choice alone.
4. **Upstream changes are named.** A step that finds a product problem fixes it on the branch at hand and names it at its gate as an amendment ([Workflow Control §7](../../references/workflow-control.md#7-amending-an-approved-artifact)).
5. **Validate before the gate.** Run `node <plugin>/scripts/check-foundation.mjs <project-root>` and report its real output.
6. **One phase, one branch.** Every step commits on `docs/architecture`, branched from the default branch once the product PR is merged (`check-baseline.mjs --product`). Its PR is opened after `tests` is approved and must be merged before `/sdlc:scaffold runtime`.
7. **Design is not provisioning.** No repositories, cloud resources, accounts, installs or paid services are created. Building the codebase foundation is the next phase, [scaffold](../scaffold/SKILL.md).

**Handoff:** end with the exit report from [Workflow Control §6](../../references/workflow-control.md#6-exit-report). After `tests`, `Next` is `/sdlc:scaffold runtime`.
