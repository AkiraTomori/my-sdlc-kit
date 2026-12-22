# SDLC workflow skill index

A verbatim mirror of [`plugins/sdlc/skills/`](../../plugins/sdlc/skills/) for a quick view of the skills the workflow has. **Do not edit here**: edit `plugins/sdlc/skills/` and copy again (`npm test` fails if the two differ).

**Workflow** skills run one gated step per call (`/sdlc:<phase> [<ID>] <step>`) and route to the **capability** skills that hold the methods; every capability skill can also be called on its own (`/sdlc:<skill> <scope>`). No skill is tied to a product, framework, database or branch. Project information comes from the `AGENTS.md` of the project in use.

| Group | Skill | Purpose | Invocation |
| --- | --- | --- | --- |
| Workflow | [guide](guide/SKILL.md) | Explain the workflow, a step, or where the project stands; suggests the next command (read-only) | Automatic or manual |
| Workflow | [setup](setup/SKILL.md) | `configure` (config file, instructions, CI gate from templates) → `verify` (files, submodule, GitHub settings; also for someone joining) | **Manual only** |
| Workflow | [product](product/SKILL.md) | Proposal (options → one direction), PRD and feature catalog, each gated | **Manual only** |
| Workflow | [architect](architect/SKILL.md) | Domain, system + ADRs, stack, data, global UI + prototype, conventions, test strategy, each gated | **Manual only** |
| Workflow | [scaffold](scaffold/SKILL.md) | Runtime → test harnesses → required CI with proof that it fails on a deliberate failure; `docs/environment.md` | **Manual only** |
| Workflow | [spec](spec/SKILL.md) | Specify one feature in gated steps: behavior → api → data → ui → check, with traceable IDs | **Manual only** |
| Workflow | [plan](plan/SKILL.md) | `design` → `review` (owner approval) → `tickets`; runs `design`, `code-review`, `to-tickets` | **Manual only** |
| Workflow | [build](build/SKILL.md) | `prepare` (reuse inventory, test plan) → `run` (test-first, simplify) → `check` (requirement matrix, verify); runs `implement` and its skills | **Manual only** |
| Workflow | [review](review/SKILL.md) | `assess`: spec-based code review with requirement matrix, findings, reviewed SHA and verdict, recorded as a review record bound to that SHA; runs `code-review` | **Manual only** |
| Workflow | [ship](ship/SKILL.md) | `pr`; `merge` (only the exact head the owner authorizes); `accept` per feature; `release` (authorized target and revision); runs `pr`, `verify` | **Manual only** |
| Capability | [grill](grill/SKILL.md) | Walk the decision tree until nothing is silently assumed, before a spec | **Manual only** |
| Capability | [sign-off](sign-off/SKILL.md) | Prepare an owner decision when the choice matters | **Manual only** |
| Capability | [domain-modeling](domain-modeling/SKILL.md) | Terms, lifecycles, invariants and ownership when they block a spec or design | Automatic or manual |
| Capability | [api-contract-design](api-contract-design/SKILL.md) | Contract shape, status codes, errors, pagination, idempotency, compatibility (used by `spec api`) | Automatic or manual |
| Capability | [database](database/SKILL.md) | Persistent data, constraints, migrations, compatibility with existing data | Automatic or manual |
| Capability | [data-impact](data-impact/SKILL.md) | Change against a pinned schema baseline: invariants, concurrency, existing rows, rollout (used by `spec data`) | Automatic or manual |
| Capability | [frontend-ui-design](frontend-ui-design/SKILL.md) | UI detail: states, accessibility, responsive layout, language | Automatic or manual |
| Capability | [design](design/SKILL.md) | Design user flows, module interfaces, data and failure behavior | Automatic or manual |
| Capability | [to-tickets](to-tickets/SKILL.md) | Cut agreed work into small, demoable tickets | **Manual only** |
| Capability | [implement](implement/SKILL.md) | Build one approved slice: reuse inventory → test plan → test-first increments → simplify → self-check against the spec | **Manual only** |
| Capability | [clean-code](clean-code/SKILL.md) | Reuse-first survey before writing; readability rules while writing (used by `implement`) | Automatic or manual |
| Capability | [tdd](tdd/SKILL.md) | Test plan from ACs and the design's test budget first, then one Red → Green → Refactor cycle per item | Automatic or manual |
| Capability | [simplify](simplify/SKILL.md) | Behavior-preserving simplification of touched code, tests green before and after | Automatic or manual |
| Capability | [verify](verify/SKILL.md) | Check observable behavior and report what actually ran (read-only) | Automatic or manual |
| Capability | [diagnose](diagnose/SKILL.md) | Debug hard bugs: build a red reproduction loop first, then hypothesise, measure, fix when allowed | Automatic or manual |
| Capability | [code-review](code-review/SKILL.md) | Review against the approved spec set: requirement matrix with code and test evidence, layer conformance, then engineering axes (forks Explore, read-only) | Automatic or manual |
| Capability | [security-review](security-review/SKILL.md) | Trace attacker-controlled values through a change's trust boundaries; control list, dependencies, workflows (read-only) | Automatic or manual |
| Capability | [browser-check](browser-check/SKILL.md) | Run the real application and record rendered evidence per screen state and viewport, with keyboard and accessibility | Automatic or manual |
| Capability | [pr](pr/SKILL.md) | Prepare a small, reviewable PR; it never merges (merging is `ship merge` or the owner) | **Manual only** |
| Capability | [handoff](handoff/SKILL.md) | Pack the current session into a handoff document for a new one | **Manual only** |
| Imported | [ui-ux-pro-max](ui-ux-pro-max/SKILL.md) | UI/UX design research (nextlevelbuilder, `2de1134`, MIT); candidates only | Automatic or manual |
| Imported | [ui-styling](ui-styling/SKILL.md) | Tailwind CSS / shadcn/ui implementation (nextlevelbuilder, `2de1134`, Apache-2.0) | Automatic or manual |

Command after installing the plugin: `/sdlc:<skill> <scope>`. For example `/sdlc:spec email sign-in`.

## Principles shared by all skills

1. Read `AGENTS.md`, the applicable spec, the code and tooling of the **current project**; never treat the skill files themselves as a source of truth.
2. Pick the one skill that fits the work; add an optional skill only when needed. There is no router and no self-running chain.
3. Determine the project's real mode (discovery, design, implementation, maintenance, operations) from evidence and the current request.
4. Before writing code: a clearly chosen outcome, acceptance examples, main dependencies. Start with an end-to-end slice; a runnable foundation task is valid when no application exists yet.
5. Follow the repo's stack, conventions, branch strategy and approval boundaries. Ask before migrating existing data, touching production, creating external resources, destructive work or merging.
6. Report what ran and what was not checked. Having documents does not mean being ready to deploy.
7. **Handoff:** suggest at most **one** next skill with a concrete scope, and do not run it.
8. Multi-step workflow skills (`product`, `architect`, `scaffold`, `spec`) follow the shared rules in [`../references/`](../references/): step contract, gates, IDs and traceability, artifact layout, and how to write `AGENTS.md`.
9. Where a project has its own lanes, approval gates or finding classes, follow its `AGENTS.md`; the full template is [`templates/AGENTS.md`](../../templates/AGENTS.md). Progress and outcomes live in the response, PR and issues, not in documents.

## Bundled agents (in `plugins/sdlc/agents/`)

| Agent | Access | Work |
| --- | --- | --- |
| `repo_explorer` | Read | Map code, dependencies and the impact of a change |
| `implementation_worker` | Read, edit, run commands | Deliver one approved result |
| `test_engineer` | Read, edit, run commands | Write and run behavior tests on disposable data |
| `code_reviewer` | Read only | Independent review: correctness, security, regressions |
