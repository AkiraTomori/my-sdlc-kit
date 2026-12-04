# Writing AGENTS.md and Related Instruction Files

How to write and maintain the instruction files that every agent session reads first. Templates: [`templates/AGENTS.md`](../../../templates/AGENTS.md) (root) and [`templates/AGENTS.scoped.md`](../../../templates/AGENTS.scoped.md) (a module or package).

## 1. The files and their jobs

| File | Job | Rule |
|---|---|---|
| Root `AGENTS.md` | Project-wide working rules, authority, docs map, lanes and gates, permissions, verified commands, routing to scoped files | The single source of instructions. Every agent and every host reads it. |
| Root `CLAUDE.md` | Adapter for Claude Code | Exactly `@AGENTS.md`. Claude-only notes, if unavoidable, go **below** the import line. |
| Scoped `AGENTS.md` (e.g. `apps/api/AGENTS.md`) | Rules that apply only inside that folder: its runtime, commands, boundaries, local conventions | Created only for a real difference (another runtime, test command, ownership boundary or permission). Never a copy of root rules. |
| Scoped `CLAUDE.md` | Adapter next to each scoped `AGENTS.md` | Exactly `@AGENTS.md`. Claude Code loads it when it works on files in that folder. |
| Plugin references (this folder) | How a workflow step runs | Linked from `AGENTS.md`, never pasted into it. |

## 2. What goes in AGENTS.md, and what does not

| Belongs in AGENTS.md | Does not belong |
|---|---|
| Authority order when documents disagree | Product requirements (→ PRD / `spec.md`) |
| Where each kind of document lives (docs map) | Design decisions (→ `design.md`, ADRs) |
| Lanes, stages, human gates, who approves what | Feature status, progress, TODOs, sprint notes |
| Mandatory invariants and the reason for non-obvious ones | Test results, review findings, bug lists (→ PR, issues) |
| Exact, verified commands per scope | How a workflow step runs (→ plugin references) |
| Permission boundaries: allowed, ask first, never | Secrets, tokens, machine-specific paths |
| Context-loading table: what to read for which task | Long tutorials on the framework |

Test for any line: *would an agent behave differently on this project if the line were missing?* If not, delete it.

## 3. How to write a rule

1. **Imperative and checkable.** "Run `pnpm --filter api test` after changing `apps/api`." not "Make sure the API is tested."
2. **One rule per bullet.** Two obligations joined by "and" become two bullets when either can fail on its own.
3. **Name the trigger.** "Before editing a migration…", "When a change touches `packages/contracts`…". A rule without a trigger is applied everywhere or nowhere.
4. **Give the reason only when the rule looks arbitrary.** One short clause ("…because CI runs on Node 18").
5. **Link, don't restate.** Point to the owning document with a relative link and, if needed, one line on why it matters here.
6. **Commands are verified.** Every command in an instruction file was run from the stated working directory and produced the stated result. An unverified command is written as `<TODO: verify>` and blocks work that depends on it.
7. **Say what to do when stuck.** Every gate rule names the stop condition and who decides ("stop and ask the owner", "stop and report both sources").

## 4. Size and structure

- Root `AGENTS.md`: aim for **under 250 lines**. Past that, move detail to the owning document or a scoped file.
- Scoped `AGENTS.md`: aim for **under 60 lines**: Scope, Contracts and designs, Commands, Guardrails, Child scopes.
- Keep the section numbers of the template. Other documents and skills cite them (for example "AGENTS.md §5.2").
- Write `None` in a section that does not apply instead of deleting it.

## 5. The managed region

Text copied from the sdlc-kit template sits between `<!-- sdlc:begin -->` and `<!-- sdlc:end -->`. Project-specific text goes **outside** the markers.

- When sdlc-kit is upgraded, compare the new template with the managed region only, and merge by hand. Text outside the markers is never touched by an upgrade.
- Inside the region, replace every `<…>` placeholder. A placeholder left in a merged file is a defect.

## 6. Scoped files

Create a scoped `AGENTS.md` when at least one holds:

- the folder has its own runtime, package manager or test command;
- it is a release unit or module with a public boundary that other code must not bypass;
- it needs a permission rule that differs from root (for example: migrations live here and need approval).

Each scoped file links its parent, and the parent lists it in **Instruction scopes**. Rules apply from the root down; a scoped rule may narrow a root rule but never relax it.

## 7. Checklist before committing an instruction file

- [ ] Every path in the file exists.
- [ ] Every command was run from its stated directory and its result recorded in the PR.
- [ ] Every link resolves.
- [ ] No `<…>` placeholder remains inside the managed region.
- [ ] No rule contradicts a plugin reference; if one must, the difference is stated with its reason.
- [ ] Approval owners are named (a person or a role), not "the team".
- [ ] No status, progress, secret or machine-specific path.
- [ ] Each scoped file is listed in its parent and has a `CLAUDE.md` adapter.

## 8. Changing instruction files

An instruction change is lane A when it fixes a link, a typo or a stale command. It is lane B when it changes a gate, a permission, an invariant or the authority order: that needs the owner's explicit approval in the PR.
