---
name: guide
description: Explain how to use the sdlc workflow, which phase and step to invoke next, what a command needs and produces, or where a project currently stands, by reading the workflow map and the project's document status lines; read-only. Use when someone asks how to use sdlc, what to run next, or is lost in the workflow.
argument-hint: "[question]"
allowed-tools: Read, Glob, Grep
disallowed-tools: Edit, Write, NotebookEdit
---

# Guide

**Question:** $ARGUMENTS. If absent, give the overview.

Help a person or agent choose the right command. This skill is **read-only**: it changes no file, approves nothing, and never runs another skill. It suggests commands for the human to invoke.

## Route the question

| Question | Read |
|---|---|
| Overview, first use, "how does this work" | [Workflow Map](references/workflow.md) |
| A specific phase or step (inputs, outputs, gate) | the Workflow Map row, then that phase's `SKILL.md` and, only if needed, its step file |
| Approval, amendments, exit reports | [Workflow Control](../../references/workflow-control.md) |
| IDs and what traces to what | [IDs and Traceability](../../references/ids-and-traceability.md) |
| Where a file lives | [Artifact Layout](../../references/artifact-layout.md) |
| Writing `AGENTS.md` | [Instructions Authoring](../../references/instructions-authoring.md) |
| "Where are we / what next?" for this project | the procedure below |

## Where are we?

1. Read `sdlc.config.json` (owner, features root, tracker) and the project's `AGENTS.md` (*Project settings*, *Project records*). Neither file: the first step is `/sdlc:setup configure`.
2. Read the `Status:` line of each document that exists, in phase order: `docs/product/proposal.md`, `PRD.md`, `docs/features/catalog.md`, `docs/architecture/README.md` and the blueprint documents, `docs/conventions/test-strategy.md`, `docs/environment.md`, then each `docs/features/FEAT-*/` (`spec.md`, `api.md`, `data-impact.md`, `ui.md`, `design.md` header).
3. The next command is the first step whose prerequisites are approved and whose own artifact is missing or Draft (`docs/environment.md` on the default branch counts as approved, whatever its status line). For build, review and ship, read the feature's evidence records (`reviews/*.md`: latest verdict and reviewed SHA; `acceptance.md`: Status) and say what must still be checked (branch, HEAD against the reviewed SHA, PR state) instead of guessing. A feature with an Approved `acceptance.md` on main is accepted.
4. When the validators are available, run `node <sdlc-kit>/plugins/sdlc/scripts/check-status.mjs <project-root>`: it prints each feature's stage derived from evidence and every ticket's State, and flags a State its evidence does not support.
5. State what you read, what is approved, what is missing, and the one suggested command. A status line is a declaration; say so when evidence is missing (for example, no validator run).

## Answer

Answer in the user's language. For a broad question: purpose, the phase map, how a step runs and closes, the human gates, then how to ask for detail. For a focused question: the direct answer first, a small table when useful. Present commands as suggestions, never as actions taken.
