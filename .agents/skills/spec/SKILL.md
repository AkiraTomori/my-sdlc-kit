---
name: spec
description: Specify one feature in four gated steps (behavior, api, data, ui) plus a final consistency check, producing spec.md, api.md, data-impact.md and ui.md with traceable IDs; use only when the owner invokes a spec step for a feature ID.
argument-hint: "<FEAT-ID|new: title> <behavior|api|data|ui|check>"
disable-model-invocation: true
---

# Spec

**Invocation:** $ARGUMENTS

Specify **one feature** from the outside in. Behavior comes first and decides which of the other steps apply. Each step produces one artifact, passes its own gate with the owner, and freezes. The steps below **are** the specification phase; no code, migration or contract implementation happens here.

Before anything else, read these shared rules. They are part of every step:

- [Workflow Control](../../references/workflow-control.md): invocation, the six-phase step contract, gate format, exit report, amendments.
- [IDs and Traceability](../../references/ids-and-traceability.md): ID formats, layer tags, coverage rules.
- [Artifact Layout](../../references/artifact-layout.md): where each file lives.
- The project's `AGENTS.md`, plus the scoped `AGENTS.md` of any folder the feature touches.

## Steps

| Invocation | Produces | Requires (status **Approved**) | Procedure |
|---|---|---|---|
| `/sdlc:spec <FEAT-ID> behavior` | `spec.md` | none (feature dependencies merged, see the step) | [behavior.md](references/behavior.md) |
| `/sdlc:spec <FEAT-ID> api` | `api.md` + contract changes under `docs/contracts/` | `spec.md` | [api.md](references/api.md) |
| `/sdlc:spec <FEAT-ID> data` | `data-impact.md` | `spec.md`, and `api.md` if api applies | [data.md](references/data.md) |
| `/sdlc:spec <FEAT-ID> ui` | `ui.md` and `ui-prototype/` (required) | `spec.md`, and `api.md` / `data-impact.md` where they apply | [ui.md](references/ui.md) |
| `/sdlc:spec <FEAT-ID> check` | no artifact; consistency report | every applicable artifact | [check.md](references/check.md) |

Order is fixed: **behavior → api → data → ui → check**. A step whose row in the Specification Set (`spec.md` §11) says *Not applicable* is skipped. Its *Next* command points at the following applicable step.

Features normally come from the approved catalog (`/sdlc:product catalog`). In a project without a catalog, use `/sdlc:spec new: <title> behavior`. The behavior step allocates the next `FEAT-NNN` ([IDs §2](../../references/ids-and-traceability.md#2-feature-folders)) and shows the ID in its gate.

## Capability skills used by the steps

Steps load these skills for their part of the work. Load only the parts named by the step.

| Step | Main method | Load when needed |
|---|---|---|
| behavior | [Acceptance Criteria guide](references/acceptance-criteria.md) | [grill](../grill/SKILL.md) for several open decisions; [domain-modeling](../domain-modeling/SKILL.md) for an unclear term, invariant or lifecycle; [sign-off](../sign-off/SKILL.md) for one consequential choice |
| api | [api-contract-design](../api-contract-design/SKILL.md) | its references for HTTP semantics, errors and compatibility |
| data | [data-impact](../data-impact/SKILL.md) | [database](../database/SKILL.md) for a new entity or relationship; [domain-modeling](../domain-modeling/SKILL.md) for ownership questions |
| ui | [frontend-ui-design](../frontend-ui-design/SKILL.md) | its state-matrix and accessibility references |
| check | the validator `scripts/check-spec.mjs` | — |

## Rules for every step

1. **One feature, one step, one artifact.** Do not draft a later step's artifact "while you are there".
2. **Upstream is read-only.** A step never edits an approved upstream artifact. If it must change, stop and follow [Amending an approved artifact](../../references/workflow-control.md#7-amending-an-approved-artifact).
3. **Cover exactly what behavior declared.** The layer tags on each AC (`@api`, `@data`, `@ui`) are the contract between steps. A downstream step covers every AC with its tag. If it finds an AC that needs its layer but has no tag, that is an amendment to `spec.md`, not a silent addition.
4. **Facts from the repository, decisions from the owner.** Never invent a requirement, provider guarantee, command or approval.
5. **Validate before the gate.** Run `node <sdlc-kit>/plugins/sdlc/scripts/check-spec.mjs <feature-folder>` when Node is available (`<sdlc-kit>` is where the kit is checked out, e.g. the submodule path in `AGENTS.md`). Report its real output. If it cannot run, say so and do its checks by hand.
6. **No progress in documents.** Artifacts hold durable behavior and decisions. Progress, results and findings go in the response and the PR.

Specification is not authorization to write code, change persistent data or publish. Committing the artifacts and opening a PR need the owner's request. They go on the branch `docs/FEAT-NNN-<slug>`, with commit subjects `docs(spec): <summary> [FEAT-NNN]` ([Git Publication §2](../../references/git-publication.md#2-commits-and-pull-requests)). Before the first push, run `check-artifacts.mjs --base origin/<default> --head HEAD --branch <branch> .`: CI fails a subject without the suffix, and published history is never rewritten.

**Handoff:** end with the exit report from [Workflow Control §6](../../references/workflow-control.md#6-exit-report). Its `Next` line names exactly one command, and you do not run it.
