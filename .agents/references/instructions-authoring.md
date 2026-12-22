# Writing AGENTS.md and Related Instruction Files

How to write and maintain the instruction files every agent session reads first. Templates: [`templates/AGENTS.md`](../../../templates/AGENTS.md) (root) and [`templates/AGENTS.scoped.md`](../../../templates/AGENTS.scoped.md) (a module or package).

## 1. The files and their jobs

| File | Job | Rule |
|---|---|---|
| Root `AGENTS.md` | What the project is: purpose, settings, where its records are, instruction scopes, invariants, guardrails | Short. Points to the workflow; never restates it. |
| Root `CLAUDE.md` | Adapter for Claude Code | Exactly `@AGENTS.md`. Claude-only notes, if unavoidable, go **below** the import line. |
| Scoped `AGENTS.md` (e.g. `apps/api/AGENTS.md`) | What one unit is: responsibility, public boundary, its designs and verified commands, its own guardrails | Created only for a real difference. Never a copy of root rules. |
| Scoped `CLAUDE.md` | Adapter next to each scoped `AGENTS.md` | Exactly `@AGENTS.md`. |
| Plugin references (this folder) | The process: lanes, stages, gates, publication, evidence, documentation rules | Linked from `AGENTS.md`; updated with the submodule. |
| `docs/environment.md` | Verified commands, services and CI checks | Written by `/sdlc:scaffold`; `AGENTS.md` links it instead of listing commands. |

## 2. What goes in AGENTS.md, and what does not

| Belongs in AGENTS.md | Does not belong |
|---|---|
| One or two sentences on what the project does and what it must preserve | The workflow, stages and gates (→ [Lanes and Stages](lanes-and-stages.md)) |
| *Project settings* a machine cannot use: owner-only documents, authority order, release mechanism | Settings scripts read: owner, branch, paths, tracker, languages (→ `sdlc.config.json`); commands (→ `docs/environment.md`) |
| *Project records*: a link and one line per approved shared document | Product requirements (→ PRD / `spec.md`), design decisions (→ `design.md`, ADRs) |
| Instruction scopes | Documentation rules and context loading (→ [Project Content](project-content.md)) |
| Project invariants an agent could break without noticing | Feature status, progress, test results, review findings |
| A few baseline guardrails | Secrets, tokens, machine-specific paths, framework tutorials |

Test for any line: *would an agent behave differently on this project if the line were missing, and is this file the only owner of that fact?* If not, delete it or link the owner.

## 3. How to write a rule

1. **Imperative and checkable.** "Run the API tests after changing `apps/api`." not "Make sure the API is tested."
2. **One rule per bullet**, with its trigger ("Before editing a migration…").
3. **Give the reason only when the rule looks arbitrary.**
4. **Link, don't restate.** Point to the owning document with a relative link.
5. **Say what to do when stuck:** the stop condition and who decides.

## 4. Size and structure

- Root `AGENTS.md`: aim for **under 120 lines**. Past that, the detail belongs in a record or a scoped file.
- Scoped `AGENTS.md`: aim for **under 60 lines**.
- Skills and references cite the project's settings by name (*Project settings*, *Project records*), never by section number.

## 5. The managed region

The *Project workflow* section sits between `<!-- sdlc:begin -->` and `<!-- sdlc:end -->`. It is a short pointer to the plugin, so an sdlc-kit upgrade rarely changes it: compare the new template's region with yours and merge by hand. Everything outside the markers is the project's and is never touched by an upgrade. Inside the region, replace the submodule path placeholder.

## 6. Scoped files

Create a scoped `AGENTS.md` when at least one holds:

- the folder has its own runtime, package manager or test command;
- it is a release unit or module with a public boundary that other code must not bypass;
- it needs a permission rule that differs from root (for example: migrations live here and need approval).

Each scoped file links its parent, and the parent lists it in *Instruction scope*. A scoped rule may narrow a root rule but never relax it.

## 7. Checklist before committing an instruction file

- [ ] Every path and link resolves.
- [ ] No `<…>` placeholder remains.
- [ ] Nothing restates a plugin reference or a project record.
- [ ] The owner is named (a person or a role), not "the team".
- [ ] No status, progress, secret or machine-specific path.
- [ ] Each scoped file is listed in its parent and has a `CLAUDE.md` adapter.

## 8. Changing instruction files

An instruction change is lane A when it fixes a link, a typo or a stale entry. It is lane B when it changes a setting, an invariant, a guardrail or the authority order: that needs the owner's explicit approval in the PR.
