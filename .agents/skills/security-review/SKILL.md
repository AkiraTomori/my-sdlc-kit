---
name: security-review
description: Review a change for exploitable weaknesses at its trust boundaries (authentication, authorization, untrusted input, secrets, dependencies, workflows), tracing each attacker-controlled value to its effect; read-only. Use when a diff touches one of these, or when a security review is asked for.
argument-hint: "[branch, range or paths]"
allowed-tools: Read, Glob, Grep
disallowed-tools: Edit, Write, NotebookEdit
---

# Security Review

**Invocation scope:** $ARGUMENTS. If absent, use only the explicitly requested task; ask when a material boundary is unclear.

Answers one question: **what can someone do with this change that the spec does not allow?** It is the method of the *security* axis of [code-review](../code-review/SKILL.md); called on its own, it returns the same findings without a verdict on the rest.

## 1. When it is mandatory

The *security* axis must be `checked` when the reviewed range touches a security path: auth, permission, crypto, middleware, webhook and upload folders, contracts, dependency manifests and lockfiles, workflows, container and infrastructure files, and the project's `securityPaths` in `sdlc.config.json`. `check-artifacts.mjs` compares the diff with the record. The list is a floor: also check when the change reads input, builds a query, command, path, URL or markup, logs personal data, or decides who may do what, wherever the file lives.

## 2. Method

1. **Boundaries.** From the diff, list each entry point (route, handler, job, webhook, form, file, CLI argument, message) and who can reach it: anonymous, any account, another tenant, an operator, a third party.
2. **Trace.** For each value such a caller controls, follow it to where it takes effect: a query, a command, a path, an outgoing request, markup, a permission decision, a log. Read the code on the way; a validator's name is not evidence that it validates.
3. **Controls.** Go through [controls.md](references/controls.md) for the boundaries found. For each control that applies, note where it is enforced (`path:line`) and the test that would fail without it.
4. **Attack the spec's refusals.** For every AC, BR or FR that refuses something, try to get around it: another verb or route to the same effect, another user's ID, a replay, two requests at once, an omitted or repeated field, an unexpected type.
5. **Dependencies.** For each added or upgraded package: why it is needed, that the name is the intended one, its maintenance and licence, install scripts, and the *Dependency scan* result. Say when the scan has not run.

## 3. Report

- One finding per root cause, in the [findings format](../code-review/references/findings.md): *Evidence* names the entry point, the path the value takes and the missing control; *Impact* says who gains what.
- **Blocker**: a reachable path to another user's data, to privilege, to code or query execution, or to a secret; a refusal in the spec that can be bypassed. **Should fix**: a missing layer behind a control that holds. A weakness with no reachable path is a question or a note.
- List what was checked and held, by control number. This becomes the evidence cell of the *security* row in the review record.
- Never print a secret that was found: give its location and type, and say it must be revoked and rotated. Removing it from the code is not enough.

Read-only. Do not probe running systems, send payloads to a shared environment or install scanners without the owner's authorization. A clean review means none of the listed controls was found missing; it is not a penetration test, and the report says so.

**Handoff:** When a useful next step exists, suggest at most one matching skill with its concrete scope; in a host supporting namespaced plugin slash commands, show the exact command. Never auto-run the next skill or infer permission to merge, deploy or change persistent data.
