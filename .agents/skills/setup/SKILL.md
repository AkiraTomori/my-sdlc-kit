---
name: setup
description: Set a project up for the sdlc workflow in two gated steps (configure, verify), writing sdlc.config.json, the instructions and the ignore rules from templates, then checking them and the GitHub settings they rely on; also checks a new team member's machine on an already configured project. Use only when the owner invokes a setup step.
argument-hint: "<configure|verify>"
disable-model-invocation: true
---

# Setup

**Invocation:** $ARGUMENTS

Everything later phases rely on: one configuration file that scripts read, and short project instructions.

Shared rules: [Workflow Control](../../references/workflow-control.md), [Git Publication](../../references/git-publication.md), [Instructions Authoring](../../references/instructions-authoring.md).

## Steps

| Invocation | Produces | Requires | Procedure |
|---|---|---|---|
| `/sdlc:setup configure` | the setup files on `chore/setup`, filled in; approved by the owner; the setup PR | the `sdlc@sdlc-kit` plugin installed (`claude plugin marketplace add AkiraTomori/my-sdlc-kit`, then `claude plugin install sdlc@sdlc-kit`) | [configure.md](references/configure.md) |
| `/sdlc:setup verify` | a readiness report; changes nothing in the repository | the setup PR open or merged | [verify.md](references/verify.md) |

**Joining a project** that is already configured: run only `/sdlc:setup verify`.

## Rules for every step

1. **Nothing is overwritten.** An existing file is compared with its template and merged with the owner's agreement; the team's own text stays.
2. **Facts are looked up, decisions are asked.** Default branch, merge methods, folders and stack come from the repository. The owner, tracker, languages and extra lane B, security and UI paths are the owner's: propose them with a reason, in one message.
3. **`chore/setup` carries only setup files.** `check-lane.mjs` rejects anything else on it.
4. **GitHub settings belong to the owner.** Requiring a check, changing a merge method or creating labels each needs their authorization for that change; read it back afterwards.
5. **No secrets.** Never open a `.env` or credential file. If one is tracked, stop and report it.

**Handoff:** end with the exit report ([Workflow Control §6](../../references/workflow-control.md#6-exit-report)); `Next` names exactly one command and is not run.
