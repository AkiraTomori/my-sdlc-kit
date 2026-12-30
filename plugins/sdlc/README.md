# SDLC — reusable delivery workflow plugin (Claude Code)

A project-agnostic plugin of scoped skills, four optional agents and a shell guard. It intentionally contains no product logic, stack, branch or deadline. Read the active repository's `AGENTS.md` first.

## Commands

**Workflow** (one gated step per call, manual): `/sdlc:<phase> [<ID>] <step>`

| Command | Steps |
| --- | --- |
| /sdlc:guide [question] | Read-only help: the workflow, a step, or where the project stands |
| /sdlc:setup <step> | configure → verify (a new team member: only verify) |
| /sdlc:product <step> | proposal → prd → catalog (check) |
| /sdlc:architect <step> | domain → system → stack → data → ui → conventions → tests |
| /sdlc:spec <FEAT-ID> <step> | behavior → api → data → ui → check |
| /sdlc:plan <FEAT-ID> <step> | strategy → review → tickets |
| /sdlc:build <TICKET-ID> <step> | prepare → run → check |
| /sdlc:review <FEAT-ID\|TICKET-ID\|branch> assess | Spec-based code review: matrix, findings, reviewed SHA, verdict |
| /sdlc:ship <FEAT-ID\|TICKET-ID\|branch> <step> | pr; merge (exact authorized head); accept, release (feature) |

**Capability** (callable on their own, and run by workflow steps): `/sdlc:<skill> <scope>`

| Command | Purpose |
| --- | --- |
| /sdlc:grill <idea> | Interview until every decision is settled (manual) |
| /sdlc:sign-off <decision> | Frame one consequential decision (manual) |
| /sdlc:domain-modeling <question> | Terms, lifecycles, invariants, ownership |
| /sdlc:api-contract-design <interface> | Contract shape, errors, compatibility |
| /sdlc:database <scope> | Data model design and integrity |
| /sdlc:data-impact <change> | Change against a pinned schema baseline |
| /sdlc:frontend-ui-design <scope> | Screens, states, accessibility, responsive layout |
| /sdlc:ui-ux-pro-max <query> | Imported: UI/UX design research |
| /sdlc:ui-styling <component> | Imported: Tailwind CSS / shadcn/ui implementation |
| /sdlc:design <scope> | Interfaces, semantics, failure behavior, test budget |
| /sdlc:to-tickets <scope> | Vertical ticket decomposition (manual) |
| /sdlc:implement <slice> | A lane A change or a whole slice in one go (manual) |
| /sdlc:clean-code <change> | Reuse-first survey and readability rules |
| /sdlc:tdd <scope> | Test plan first, then Red–Green–Refactor per item |
| /sdlc:simplify <paths> | Behavior-preserving simplification of touched code |
| /sdlc:verify <scope> | Run checks and report evidence |
| /sdlc:diagnose <symptom> | Loop-first bug diagnosis |
| /sdlc:code-review <change> | Read-only review against the spec set |
| /sdlc:security-review <change> | Trust boundaries traced, controls checked (read-only) |
| /sdlc:browser-check <screens> | Rendered evidence: states, viewports, keyboard, accessibility |
| /sdlc:pr <scope> | Open or update a PR without merging (manual) |
| /sdlc:handoff <next-focus> | Session handoff document (manual) |

Workflow steps check prerequisites, run named parts of capability skills and stop at a gate; they never advance on their own. Planning does not authorize implementation; PR creation does not authorize merge.

## Package structure

- `.claude-plugin/plugin.json`: Claude Code metadata.
- `skills/<name>/SKILL.md`: ten workflow skills (`guide`, `setup`, `product`, `architect`, `scaffold`, `spec`, `plan`, `build`, `review`, `ship`), twenty-two capability skills (two imported, with `UPSTREAM.md`); some carry `references/` and `assets/` they load on demand.
- `references/`: the process: lanes and stages, workflow control, git publication, work items and evidence, project content, IDs and traceability, artifact layout, writing `AGENTS.md`.
- `scripts/check-foundation.mjs` and `scripts/check-spec.mjs`: validators for the product/architecture documents and for a feature's specification set (Node >= 18, no dependencies).
- `templates/`: the project files `/sdlc:setup configure` copies (`sdlc.config.json`, `AGENTS.md`, `CLAUDE.md`, Claude settings, PR template, workflows, test strategy).
- `scripts/init-project.mjs`, `scripts/check-setup.mjs`, `scripts/config.mjs`, `schemas/sdlc.config.schema.json`: copy the templates, verify a setup, and define `sdlc.config.json`.
- Every validator only reports: findings are warnings and the exit code is 0.
- `hooks/hooks.json` + `hooks/guard-actions.mjs`: a `PreToolUse` guard for Bash, active whenever the plugin is enabled. Needs Node.js. It is a best-effort backstop, not a security boundary.

Installation is required before the namespaced slash commands exist. See the repository root README for how to install it.

## Workflow discipline

- Read actual project context and approvals, not another product's stack.
- Choose one bounded result, then the relevant skills.
- Follow the project's lanes, approval gates and finding classes; the skills describe a step, [Lanes and Stages](references/lanes-and-stages.md) decides when it applies, the project's `AGENTS.md` supplies its settings.
- Verify the real state and label checks passed / failed / skipped / not run.
- Propose at most one next exact command and never auto-execute it.
- Keep branch strategy and business rules in the host project, not in this package.
