# <Scope name> — Scoped Agent Instructions

<!-- Copy to the root of a module or release unit (e.g. apps/api/AGENTS.md) and add a CLAUDE.md next to it containing
     exactly "@AGENTS.md". Create a scoped file only for a real difference: another runtime or test command, a public
     boundary, or a different permission. Aim for under 60 lines. Never copy root rules; a scoped rule may narrow a root
     rule but never relax it. Guide: sdlc-kit plugins/sdlc/references/instructions-authoring.md. -->

## 1. Scope

- **Path:** `<repository-relative path>`
- **Responsibility:** <what this unit owns>
- **Public boundary:** <what other code may use: exported module, HTTP API, package entry point>; everything else is internal.
- **Parent instructions:** [AGENTS.md](<relative path to parent AGENTS.md>)

## 2. Designs and contracts

<!-- Only documents that govern this folder, each with one line on when to read it. -->

- <What it governs> — [<document or section>](<relative path#anchor>)

## 3. Commands

<!-- Every command verified from the stated working directory. Unverified: write <TODO: verify> and treat as blocking. -->

| Purpose | Command | Working directory |
|---|---|---|
| Focused tests | `<command>` | `<path>` |
| Typecheck / lint | `<command>` | `<path>` |
| Full gate for this unit | `<command>` | `<path>` |

## 4. Guardrails

<!-- Only rules specific to this scope. -->

- <Rule, with its trigger>

## 5. Child scopes

None.
