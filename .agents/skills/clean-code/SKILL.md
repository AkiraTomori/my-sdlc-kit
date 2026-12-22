---
name: clean-code
description: Write the smallest readable change that reuses what the codebase already has, by surveying existing modules, helpers, patterns and tests before writing and following the project's conventions while writing; use whenever production or test code is about to be written or changed.
argument-hint: "[change]"
---

# Clean Code

**Invocation scope:** $ARGUMENTS. If absent, use the change being implemented.

Good code here means: **a reader who knows this codebase understands the change quickly, and it looks like the rest of the codebase.** Fewer new concepts beat clever ones. Reuse beats re-implementation. The project's conventions beat personal taste.

## 1. Before writing: reuse first

Follow [reuse-first.md](references/reuse-first.md). Survey the codebase for what already does, or almost does, the job: modules, services, helpers, validators, error types, API clients, UI components, hooks, test fixtures and factories. Write a **reuse inventory** before the first edit, starting from `design.md` §14 when there is one ([where it is recorded](references/reuse-first.md#4-recording-it)):

| Need | Decision | Existing code | Why |
|---|---|---|---|
| validate email | reuse | `src/shared/validation.ts` `isEmail` | same rule as sign-up |
| send reset email | extend | `src/mail/mail.service.ts` `MailService.send` | add the template `reset-link` |
| hash the reset token | new | — | searched `hash`, `sha256`, `token`: only the password hasher, which is slow by design |

## 2. While writing

Follow [readability.md](references/readability.md) and the project's conventions (`docs/conventions/*.md`, `CV-` rules) over any general rule. In short:

- **Names** come from the domain glossary; one name per concept.
- **Functions** do one thing at one level of abstraction; guard clauses over nesting.
- **Errors** use the project's error types and the contract's error types; never swallow, never leak internals.
- **No speculative generality**: no option, parameter, layer or interface that nothing uses yet.
- **No duplication of a rule**: one business rule lives in one place; copies of *incidental* code are fine until a real shared shape appears.
- **Comments** say why, not what. Delete dead code; do not comment it out.
- **Match the neighbours**: file layout, import style, test style and error handling follow the surrounding code.

## 3. After green

Run the [simplify](../simplify/SKILL.md) pass on the code touched by the change, with tests green before and after.

## Checklist

- [ ] The reuse inventory was written before the first edit; every "new" row says why nothing existing fits.
- [ ] No new helper, type or component duplicates an existing one.
- [ ] Names match the glossary and the neighbouring code.
- [ ] No unused parameter, option, export, branch or file was added.
- [ ] Every `CV-` rule that applies to the touched paths holds.
- [ ] The diff contains only what the change needs (no drive-by refactors; those are suggested separately).

**Handoff:** When a useful next step exists, suggest at most one matching skill with its concrete scope; in a host supporting namespaced plugin slash commands, show the exact command. Never auto-run the next skill or infer permission to merge, deploy or change persistent data.
