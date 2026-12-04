# sdlc-kit

A reusable SDLC workflow for **Claude Code**, packaged as a plugin you attach to any project as a **git submodule**. Distilled from the way of working in Fablewelf, AskPay, DataMate and G-Scores.

The plugin contains no business logic, stack or deadline from any project. What is specific to a project lives in that project's own `AGENTS.md` (a template is provided).

## What is inside

```
.claude-plugin/marketplace.json   the repo root is a marketplace (name: sdlc-kit)
plugins/sdlc/
  skills/        23 skills: product architect spec design implement verify review pr
                 + database frontend-ui-design to-tickets tdd sign-off
                 + grill diagnose handoff
                 + api-contract-design data-impact domain-modeling clean-code simplify
                 + imported: ui-ux-pro-max ui-styling (see Imported skills)
  references/    shared workflow rules: step contract and gates, IDs and traceability,
                 artifact layout, how to write AGENTS.md
  scripts/       check-foundation.mjs: validates product and architecture documents
                 check-spec.mjs: validates a feature's specification set
  agents/        4 agents: repo_explorer implementation_worker test_engineer code_reviewer
  hooks/         guard-actions.mjs + hooks.json (PreToolUse for Bash)
templates/       AGENTS.md, AGENTS.scoped.md, CLAUDE.md, settings.json,
                 pull_request_template.md, test-strategy.md to copy into a project
.agents/         verbatim mirror of the skills (+ index README) and references, to browse the workflow
tests/           tests for the guard, both validators (with a worked example project and
                 feature in tests/fixtures/) and the mirror (not packaged in the plugin)
```

To see which skills the workflow has, open [`.agents/skills/README.md`](.agents/skills/README.md). Claude Code does not read that folder; it is for reference only.

The workflow in one sentence: **pick exactly one skill for the work at hand, report what actually ran when done, suggest exactly one next command and do not run it.** Planning does not permit writing code; opening a PR does not permit merging it; migrations, real data and deployment are untouched until the owner agrees.

| When | Command |
|---|---|
| The idea is still vague and you want to be questioned before a spec | `/sdlc:grill <idea>` |
| Settle the product: proposal (options → one direction), PRD, feature catalog | `/sdlc:product <proposal\|prd\|catalog\|check>` |
| Build the blueprint: domain, system + ADRs, stack, data, global UI + prototype, conventions, test strategy | `/sdlc:architect <domain\|system\|stack\|data\|ui\|conventions\|tests>` |
| Specify a feature: behavior, then API, data, UI, then a consistency check | `/sdlc:spec <FEAT-ID> <behavior\|api\|data\|ui\|check>` |
| Design flows, module interfaces, failure behavior | `/sdlc:design <slice>` |
| Data, constraints, migrations | `/sdlc:database <scope>` |
| Cut a spec into small demoable tasks | `/sdlc:to-tickets <spec>` |
| Write code for an **approved** slice: reuse inventory → test plan → test-first increments → simplify → self-check against the spec | `/sdlc:implement <slice>` |
| Drive one behavior test-first from a written test plan | `/sdlc:tdd <behavior>` |
| Make touched code easier to read without changing behavior | `/sdlc:simplify <paths or range>` |
| Check behavior and report real evidence | `/sdlc:verify <scope>` |
| Review a change (read-only) | `/sdlc:review <branch or PR>` |
| Open a PR, without merging | `/sdlc:pr <scope>` |
| UI, accessibility, responsive layout | `/sdlc:frontend-ui-design <screen>` |
| A decision affecting scope, safety or cost | `/sdlc:sign-off <decision>` |
| Hard bug, flaky test, slowness | `/sdlc:diagnose <symptom>` |
| Session ending or context full, move to a new session | `/sdlc:handoff <next session's focus>` |

`product`, `architect`, `spec`, `implement`, `pr`, `sign-off`, `to-tickets`, `grill` and `handoff` run only when you call them. `diagnose` may trigger itself when you report a bug, but it changes code only when you allow it.

## Foundation phase

A new project first settles **what** to build and **on what**, once, before any feature is specified. Every step has its own owner gate.

| Command | Writes | Must hold before the gate |
|---|---|---|
| `/sdlc:product proposal` | `docs/product/proposal.md` | problem with evidence; ≥ 2 genuinely different options (`OPT-`) screened against hard constraints and compared; one chosen by the owner |
| `/sdlc:product prd` | `docs/product/PRD.md` | goals (`G-`) each with a metric (`SC-`) and owner-set target; journeys (`UJ-`) each covered by requirements (`REQ-`); quality requirements (`QR-`) measurable; constraints (`CON-`) with authority |
| `/sdlc:product catalog` | `docs/features/catalog.md` | outcome-shaped features (`FEAT-`) covering every REQ and UJ; justified, acyclic dependencies; delivery order |
| `/sdlc:architect domain` | domain model + Blueprint set | language, areas, invariants (`INV-`), scenario walks; which of system/data/ui apply |
| `/sdlc:architect system` | system design + ADRs | every QR in a driver (`DRV-`); each driver addressed by an ADR or section and verified by a quality scenario (`QS-`) or fitness function (`FF-`) |
| `/sdlc:architect stack` | tech stack + ADRs | each choice (`STK-`) compares ≥ 2 candidates against hard constraints; versions and support checked with sources |
| `/sdlc:architect data` | database design | entities, integrity, indexes from access patterns, concurrency, lifecycle |
| `/sdlc:architect ui` | `docs/ui/` README, `tokens.css`, `prototype/` | chosen direction, tokens with contrast, component states, prototype checked in a real browser at each viewport |
| `/sdlc:architect conventions` | `docs/conventions/*.md` | each rule (`CV-`) has scope and enforcement |
| `/sdlc:architect tests` | `docs/conventions/test-strategy.md` | risk → check (`CHK-`) catalogue covering every QS and FF; final blueprint check |

The chain **OPT → G/UJ/REQ/QR/CON → FEAT → DRV → ADR/STK → QS/FF → CHK** is checked by `check-foundation.mjs`. A worked example is in [`tests/fixtures/project/`](tests/fixtures/project/). Then each feature from the catalog goes through the specification phase below.

```bash
node tools/sdlc-kit/plugins/sdlc/scripts/check-foundation.mjs .              # before every foundation gate
node tools/sdlc-kit/plugins/sdlc/scripts/check-foundation.mjs --complete .   # at /sdlc:architect tests
```

## Specification phase

`/sdlc:spec` runs one step per call, in a fixed order, each with its own owner gate:

| Step | Writes | Must cover | Uses |
|---|---|---|---|
| `behavior` | `spec.md` | rules (BR), requirements (FR, NFR), acceptance criteria (AC) as Gherkin with `@FR-/@BR-` and layer tags `@api @data @ui`; the Specification Set says which later steps apply | `grill`, `domain-modeling`, `sign-off` |
| `api` | `api.md` + the contract | every `@api` AC → operation, success, each refusal → status and error type; compatibility of changes | `api-contract-design` |
| `data` | `data-impact.md` | every `@data` AC → entity and operation; where each invariant is enforced; concurrency; existing rows and rollout | `data-impact`, `database` |
| `ui` | `ui.md` (+ optional prototype) | every `@ui` AC → screen and state; full state matrix; copy keys; accessibility | `frontend-ui-design` |
| `check` | nothing | `check-spec.mjs --complete` plus cross-artifact consistency | — |

Each step follows the same contract (entry check → read set → applicability → work → self-check → gate) from [`plugins/sdlc/references/workflow-control.md`](plugins/sdlc/references/workflow-control.md). IDs and coverage rules are in [`ids-and-traceability.md`](plugins/sdlc/references/ids-and-traceability.md). A worked example is in [`tests/fixtures/features/FEAT-001-password-reset/`](tests/fixtures/features/FEAT-001-password-reset/).

Run the validator in a project (adjust the submodule path):

```bash
node tools/sdlc-kit/plugins/sdlc/scripts/check-spec.mjs docs/features            # while drafting
node tools/sdlc-kit/plugins/sdlc/scripts/check-spec.mjs --complete docs/features/FEAT-003-x   # spec check step
```

## Process: lanes and gates

Every task is put in a lane first. **Lane A** is a small change (docs, test fixes, small maintenance inside merged scope): do it, check proportionately, open a PR. **Lane B** is every feature, and every change touching contracts, data, security, concurrency, architecture or new behavior:

(once per project: product → architect) → requirements (spec: behavior → api → data → ui → check) → design (Proposed) → design review → **owner approval** → spike if needed → implementation + TDD → verify → review (record the SHA) → PR → green CI and **owner merge**.

Review findings have three classes: **Blocker**, **Should fix**, **Deferred**. The full version (exit criteria of each stage, documentation rules, design layout) is in [`templates/AGENTS.md`](templates/AGENTS.md); the project's own `AGENTS.md` is the rule, skills only say how to do one step.

## What the workflow looks like

The diagram below is the lane B flow.

```mermaid
flowchart LR
    idea([Idea / request]) --> grill["grill<br/>ask until nothing is left"]
    idea -. already clear .-> spec
    grill -->|owner confirms| spec["spec<br/>behavior → api → data → ui → check"]
    spec --> design["design (Proposed)<br/>+ database / frontend-ui-design"]
    design --> dreview["design review"]
    dreview --> approve{{"owner approval"}}
    approve --> impl["implement<br/>+ tdd"]
    approve -. work needs splitting .-> tickets["to-tickets"]
    tickets --> impl
    impl --> verify["verify<br/>record SHA"]
    verify --> review["review"]
    review --> pr(["pr<br/>no merge"])
    pr --> merge{{"green CI + owner merge"}}
    small([Lane A: small change]) --> impl
    verify -->|failing / flaky| diag["diagnose<br/>red loop → hypotheses → fix"]
    bug([Bug report]) --> diag
    diag -->|fix allowed| impl
    signoff{{"sign-off<br/>major decision"}} -.-> spec
    signoff -.-> design
    handoff[/"handoff<br/>to a new session"/] -.-> impl
```

Reading the diagram:
- **Solid arrows** are the usual flow, **dotted arrows** are shortcuts or steps used only when needed. No step runs the next one: each skill only **suggests** one command, and you decide whether to call it.
- **`owner approval` and `owner merge` are human gates** (`sign-off` only helps frame a decision). Without an explicit owner statement a design stays a proposal. Lane A needs no design document.
- **`grill` comes before `spec`.** Use it when the idea is vague: the agent asks in rounds, each question with a recommended answer, looks up facts in the repo itself and asks you only about *decisions*. It ends when no question is left and you confirm the summary, then moves to `spec`.
- **`diagnose` is a branch** from `verify` or from a bug report. A command that reproduces the bug (red on the exact symptom, fast, stable) is required before guessing a cause. The fix goes through `implement` + `tdd`, and the regression test is the minimised reproduction.
- **`handoff` can be used at any point** when the session is running out of context: it records state, decisions, paths and exactly one `/sdlc:*` command for the new session to run first.

An example round: `/sdlc:grill email sign-in` → confirm the summary → `/sdlc:spec new: email sign-in behavior` (allocates FEAT-004) → `/sdlc:spec FEAT-004 api` → `/sdlc:spec FEAT-004 data` → `/sdlc:spec FEAT-004 ui` → `/sdlc:spec FEAT-004 check` → `/sdlc:design send-magic-link slice` → `/sdlc:review <design.md>` → owner approves → `/sdlc:implement send-magic-link slice` → `/sdlc:verify` reports a flaky link-expiry test → `/sdlc:diagnose link expires early` → fix allowed → `/sdlc:verify` → `/sdlc:review` → `/sdlc:pr`.

## Attaching to a project

From the project root (the sample path is `tools/sdlc-kit`):

```bash
# 1. Add the submodule. Do not put it in a folder ignored by .gitignore (vendor/, node_modules/...).
git submodule add <sdlc-kit-repo-url> tools/sdlc-kit

# 2. Copy the templates, then adapt them. If a file already exists, merge by hand.
cp tools/sdlc-kit/templates/AGENTS.md   AGENTS.md
cp tools/sdlc-kit/templates/CLAUDE.md   CLAUDE.md
# for each module that needs its own rules (see plugins/sdlc/references/instructions-authoring.md):
#   cp tools/sdlc-kit/templates/AGENTS.scoped.md apps/api/AGENTS.md && cp tools/sdlc-kit/templates/CLAUDE.md apps/api/CLAUDE.md
mkdir -p .claude && cp tools/sdlc-kit/templates/settings.json .claude/settings.json
mkdir -p .github && cp tools/sdlc-kit/templates/pull_request_template.md .github/pull_request_template.md
mkdir -p docs/conventions && cp tools/sdlc-kit/templates/test-strategy.md docs/conventions/test-strategy.md   # /sdlc:architect tests fills its §8

# 3. Register the marketplace and install the plugin (once per machine)
claude plugin marketplace add ./tools/sdlc-kit
claude plugin install sdlc@sdlc-kit --scope project
claude plugin list
```

If you change the submodule path, update `path` under `extraKnownMarketplaces` in `.claude/settings.json` to match. After installing, restart Claude Code and try `/sdlc:spec <scope>`.

**Cloning a project that already has the submodule:**

```bash
git clone --recurse-submodules <project-url>
# or, if already cloned:
git submodule update --init
```

**Updating the workflow:**

```bash
git submodule update --remote tools/sdlc-kit
git add tools/sdlc-kit && git commit -m "chore: update sdlc-kit"
```

Each project pins a specific commit, so updating this repo breaks no other project until you upgrade it on purpose.

Upgrading the submodule updates only the skills; **templates already copied into a project do not change**. To use the new process in `AGENTS.md` or the PR template, merge them by hand.

### If a project used to copy the skills into its repo

Older repos (Fablewelf, AskPay, DataMate, G-Scores) have `plugins/sdlc/`, `.agents/`, `.codex/`, the hook `.claude/hooks/guard-actions.cjs` and their own marketplace named like `<name>-sdlc`. When moving to the submodule, remove those, or you will have **two guards running** and **two `sdlc` plugins registering** the `/sdlc:*` commands:

1. Delete the old `plugins/sdlc/`, `.agents/skills/`, `.claude-plugin/marketplace.json` (and `.codex/` if you do not use Codex).
2. Remove the `hooks.PreToolUse` block pointing at `guard-actions.cjs` and the `ask` entries for push/migrate/deploy in `.claude/settings.json`. The plugin hook covers them. If you keep `ask: ["Bash(git push *)"]`, the relaxations below have no effect.
3. `claude plugin uninstall sdlc@<old-name>` and `claude plugin marketplace remove <old-name>`.
4. Keep `AGENTS.md`: it is the project's own part.

## Guard (`guard-actions.mjs`)

The hook ships with the plugin, so a project needs no extra configuration. It splits a command into the commands that actually run (it understands quotes, `&&`, `|`, heredocs, `npx`, `pnpm exec`, `VAR=x`, `bash -c`), so a commit message or a `grep` that merely *mentions* `git push --force` is not blocked by mistake.

| Action | Result |
|---|---|
| `git push --force`, `-f`, `+refspec` | **Deny** |
| Push to a protected branch (`main`, `master`, `develop`, `production`, `staging`, `release/*`…), bare `git push` on a protected branch or when the branch cannot be determined, `--force-with-lease`, `--delete`, `--tags`, `--mirror`, `--all`, push to a `heroku`/`dokku` remote | Ask |
| Push to an ordinary branch (`git push -u origin feat/x`, `git push` while on `feat/x`) | Allow |
| `gh pr merge` | Ask |
| `prisma migrate reset/deploy/resolve`, `db push --accept-data-loss`, `db execute`; ORM commands with `drop/reset/rollback/undo/flush…` | Ask |
| `prisma migrate dev/status/diff`, `generate`, `db push`, `npm run seed`, `db:migrate`, `db:seed` | Allow |
| Any DB/seed/migrate command mentioning `prod`/`production`/`staging` or pointing at a non-local host | Ask |
| `DROP DATABASE/TABLE`, `TRUNCATE`, `DELETE FROM` without `WHERE` (through `psql`, `mysql`, `sqlite3`…) | Ask |
| Deploy/publish: `vercel`, `wrangler`, `netlify`, `firebase`, `fly`, `railway`, `render`, `heroku` (release commands), `npm run deploy/release/publish`, `npm publish` | Ask |
| `docker volume prune`, `docker system prune --volumes` | Ask |
| `docker system prune` (without `--volumes`), `docker compose …` | Allow |

Change the protected branch list with an environment variable (comma-separated, a trailing `*` is supported): `SDLC_PROTECTED_BRANCHES="main,release/*"`.

This is an extra layer of defence, **not** a security boundary: indirect scripts, other tools and hand-typed commands still need controls in the repo or environment. "Do not commit, push, create a PR, merge or deploy unless the owner asked" remains a rule in `AGENTS.md`; the hook is only a backstop. The hook cannot stop reads of `.env`, so the `Read(./.env)` ban is in `templates/settings.json`.

## Developing this repo

```bash
npm test      # guard tests (Node >= 18, nothing to install)
claude plugin validate .
claude plugin validate ./plugins/sdlc
```

Rules:
- Everything in this repository is written in English. A project chooses its own language in its `AGENTS.md`.
- The canonical copy of the skills is `plugins/sdlc/skills/` and of the shared references `plugins/sdlc/references/`. Edit there, then copy (`cp -R plugins/sdlc/skills/. .agents/skills/ && cp -R plugins/sdlc/references/. .agents/references/`, keeping the mirror's `README.md`); `npm test` fails if they differ.
- When an artifact format changes, update its template (`skills/*/assets/`), the validator that parses it, its tests and the example fixture (`tests/fixtures/`) together.
- Skills and agents must stay **generic**: no project names, business IDs, paths, deadlines or specific stacks in `plugins/sdlc/`. Those belong in the project's `AGENTS.md`.
- When plugin behavior changes, bump `version` in `plugins/sdlc/.claude-plugin/plugin.json` and tag it.
- When a rule in `guard-actions.mjs` changes, add cases to `tests/guard-actions.test.mjs` in both directions (allow and ask/deny).
- `plugins/sdlc/skills/{tdd,grill,diagnose,handoff}/` are adapted from [mattpocock/skills](https://github.com/mattpocock/skills), MIT license (`LICENSE.mattpocock` in each folder).
- Imported skills keep an `UPSTREAM.md` (source, pinned revision, licence, local changes). Do not edit them beyond the listed local changes; update by re-importing a newer pinned revision.

## Imported skills

| Skill | Upstream | Revision | Licence | Used for |
|---|---|---|---|---|
| [ui-ux-pro-max](plugins/sdlc/skills/ui-ux-pro-max/UPSTREAM.md) | nextlevelbuilder/ui-ux-pro-max-skill | `2de1134` | MIT | design research: styles, palettes, type, UX guidelines, stack practices (candidates checked against the project's UI rules) |
| [ui-styling](plugins/sdlc/skills/ui-styling/UPSTREAM.md) | nextlevelbuilder/ui-ux-pro-max-skill | `2de1134` | Apache-2.0 | implementing tokens, theming and accessible components when the stack uses Tailwind CSS / shadcn/ui |

Their scripts need Python 3 (standard library only); `ui-styling`'s scripts call `npx` and change the project, so they run only inside an approved implementation slice.
