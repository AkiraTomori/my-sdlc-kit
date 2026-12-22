# sdlc-kit

A gated, traceable software-delivery workflow for **Claude Code**, packaged as a plugin you attach to any project as a **git submodule**. It takes a product from a first proposal to accepted features: decide the direction, write the PRD and feature catalog, establish the architecture, scaffold a codebase whose CI provably enforces its checks, then specify, plan, build, review and ship each feature, with a human gate at every decision.

The plugin contains no business logic, stack or deadline from any project. What is specific to a project lives in that project's own short `AGENTS.md` (what the project is, its settings and where its records are; a template is provided); the process itself lives in the plugin's [references](plugins/sdlc/references/). Distilled from the way of working in Fablewelf, AskPay, DataMate and G-Scores.

## Why sdlc-kit?

- **One command grammar.** Nine workflow phases, each run one step at a time: `/sdlc:<phase> [<ID>] <step>`.
- **Gated, not automatic.** Every step checks its prerequisites, does one job, self-checks, and stops for the owner. It suggests exactly one next command and never runs it.
- **Traceable.** Stable IDs link the chosen option to goals, requirements, features, drivers, ADRs, acceptance criteria, contracts, data changes, screens, tests and review findings. Validators check the links, and a CI gate runs them on every PR.
- **Reviews that are checked themselves.** A review accounts for every axis, tries to disprove its own findings, and needs a security pass or rendered browser evidence when the diff touches those files. CI rejects a record that skips one.
- **Evidence, not claims.** Each confirmed review is recorded against the exact SHA it reviewed, and CI refuses a PR whose head drifted from it; a feature is accepted only when its acceptance record (every AC → merged PR → passing test) is merged.
- **Spec-driven to the end.** Code is planned test-first from the spec, written reuse-first, and reviewed against the spec with a requirement matrix.
- **Methods stay reusable.** Workflow steps run named parts of focused capability skills (`tdd`, `code-review`, `api-contract-design`…), which you can also call on their own.
- **Safe by default.** A shell guard asks before protected pushes, merges, destructive database commands and deploys.

## Get started

### Prerequisites

- [Claude Code](https://docs.claude.com/en/docs/claude-code) with plugin support.
- Node.js 18 or later (guard hook and validators; nothing to install).
- Git, with the project as a repository.
- Python 3 only if you use the imported UI research and styling scripts.

### Attach to a project

From the project root (the sample path is `tools/sdlc-kit`):

```bash
# 1. Add the submodule. Do not put it in a folder ignored by .gitignore (vendor/, node_modules/...).
git submodule add <sdlc-kit-repo-url> tools/sdlc-kit

# 2. Register the marketplace and install the plugin (once per machine)
claude plugin marketplace add ./tools/sdlc-kit
claude plugin install sdlc@sdlc-kit --scope project
claude plugin list
```

Restart Claude Code, then let the setup phase do the rest:

```
/sdlc:setup configure     copies the templates (never overwriting), asks for the decisions, opens the setup PR
/sdlc:setup verify        checks the files, the submodule and GitHub: permission, merge method, required check
/sdlc:guide               how the workflow works and what to run next
```

`configure` runs `node tools/sdlc-kit/plugins/sdlc/scripts/init-project.mjs .`, which you can also run by hand; `verify` runs `check-setup.mjs --remote .`. Someone who joins a project later runs only `verify`.

**Project configuration.** [`sdlc.config.json`](templates/sdlc.config.json) at the project root holds what scripts and CI read: owner, default branch, merge method, submodule path, features root, tracker, code folders, lane B, security and UI paths, languages ([schema](plugins/sdlc/schemas/sdlc.config.schema.json)). Gates read it at the merge base, so a PR cannot loosen the rules it is checked against. A project without the file keeps working from its `AGENTS.md` table.

For a new product, the first step is `/sdlc:product proposal`. An existing codebase still runs `/sdlc:scaffold` once: it records what already works and proves the CI gate. For an existing codebase with a PRD and features already decided, start where your documents stop: `/sdlc:guide where are we?` reads their status lines and suggests the next step.

**Cloning a project that already has the submodule:** `git clone --recurse-submodules <project-url>` (or `git submodule update --init`).

**Updating the workflow:**

```bash
git submodule update --remote tools/sdlc-kit
git add tools/sdlc-kit && git commit -m "chore: update sdlc-kit"
```

Each project pins a commit, so updating this repository breaks no project until it upgrades on purpose. The CI gate runs the validators of the pinned commit, so bumping the submodule updates the rules for the agent and for CI together. Process rules live in the plugin's references, so most upgrades need no change in the project. Templates already copied into a project do not change: merge the managed region of `AGENTS.md` (`<!-- sdlc:begin -->` … `<!-- sdlc:end -->`, a short pointer to the plugin), the PR template and the CI workflow by hand.

**Upgrading to 1.8.0:** designs gain *§14 Existing code* and started tickets a `#### Reuse` table. Approved designs and tickets without them only get a warning; nothing has to be rewritten. A codebase with several ways to do the same work can name the one to follow in the optional `docs/conventions/patterns.md` (`/sdlc:architect conventions`).

**Upgrading to 1.7.0:** reviews are stricter. Records already merged stay valid, but a PR open during the upgrade needs a new `/sdlc:review <ID> assess`, because only `Format: 2` records can bind a PR. Run `/sdlc:setup configure` to move the machine-read settings out of the `AGENTS.md` table into `sdlc.config.json`, and add `templates/workflows/security.yml` through `/sdlc:scaffold ci` (until then `check-foundation.mjs` warns).

<details>
<summary>Migrating a project that used to copy the skills into its repo</summary>

Older repos (Fablewelf, AskPay, DataMate, G-Scores) have `plugins/sdlc/`, `.agents/`, `.codex/`, the hook `.claude/hooks/guard-actions.cjs` and their own marketplace named like `<name>-sdlc`. Remove those when moving to the submodule, or you will have **two guards running** and **two `sdlc` plugins registering** the `/sdlc:*` commands:

1. Delete the old `plugins/sdlc/`, `.agents/skills/`, `.claude-plugin/marketplace.json` (and `.codex/` if you do not use Codex).
2. Remove the `hooks.PreToolUse` block pointing at `guard-actions.cjs` and the `ask` entries for push/migrate/deploy in `.claude/settings.json`. The plugin hook covers them.
3. `claude plugin uninstall sdlc@<old-name>` and `claude plugin marketplace remove <old-name>`.
4. Keep `AGENTS.md`: it is the project's own part.

</details>

## The workflow

```mermaid
flowchart TD
    Z[Setup<br/>configure → verify, owner merges] --> A[Product<br/>proposal → PRD → catalog] --> B[Architect<br/>domain → system → stack → data → UI → conventions → tests]
    B --> S[Scaffold<br/>runtime → tests → CI, owner merges]
    S --> C[Spec<br/>behavior → API → data → UI → check]
    C --> D[Plan<br/>strategy → review → tickets]
    D --> E[Build<br/>prepare → run → check]
    E --> F[Review<br/>assess]
    F -- Blockers --> E
    F --> G[Ship: PR<br/>owner merges]
    G -- next ticket --> E
    G -- all slices merged --> H[Ship: accept feature]
    H -- owner authorizes target + revision --> R[Ship: release]
    H -- next feature in catalog order --> C
```

| Workflow | What it does | Invocation |
|---|---|---|
| **Guide** | Explain the workflow, a step, or where the project stands. Read-only. | `/sdlc:guide [question]` |
| **Setup** | Config file, instructions and CI gate from templates, then a check of the files and of GitHub. | `/sdlc:setup <configure\|verify>` |
| **Product** | Choose a direction among compared options, define the PRD, cut the feature catalog. | `/sdlc:product <proposal\|prd\|catalog\|check>` |
| **Architect** | Domain model, system design with drivers and ADRs, compared stack, data design, global UI with a browser-checked prototype, conventions, test strategy. | `/sdlc:architect <domain\|system\|stack\|data\|ui\|conventions\|tests>` |
| **Scaffold** | A runnable codebase per the blueprint, a proven harness per test layer, CI required on the default branch, and proof that it fails on a deliberate failure; recorded in `docs/environment.md`. | `/sdlc:scaffold <runtime\|tests\|ci>` |
| **Spec** | A feature's behavior and acceptance criteria, then its API, data and UI contracts, then a consistency check. | `/sdlc:spec <FEAT-ID> <behavior\|api\|data\|ui\|check>` |
| **Plan** | The delivery strategy (`design.md`), its review and owner approval, then the tickets (one or more). Build works ticket by ticket, each split into tasks. | `/sdlc:plan <FEAT-ID> <strategy\|review\|tickets>` |
| **Build** | Reuse inventory and test plan, test-first increments with a simplify pass, self-check against the spec and verification. | `/sdlc:build <TICKET-ID> <prepare\|run\|check>` |
| **Review** | Assess the built change against its spec set and design: requirement matrix with code and test evidence, layer conformance, findings, reviewed SHA, verdict. Changes no code; after the owner confirms, commits the review record bound to that SHA. | `/sdlc:review <FEAT-ID\|TICKET-ID\|branch> assess` |
| **Ship** | Open the pull request; merge it only at the exact head the owner authorizes (or the owner merges); accept the feature once all its work is merged, and release it only to the target and revision the owner authorizes, through an acceptance record merged by its own PR. | `/sdlc:ship <FEAT-ID\|TICKET-ID\|branch> <pr\|merge\|accept\|release>` |

These are skill invocations in Claude Code, not shell commands. A feature ID looks like `FEAT-001`, a ticket ID `FEAT-001-T01`; use the IDs allocated in your project. Steps recorded as *Not applicable* (architect's Blueprint set, spec's Specification set, plan's slice-size check) are skipped.

### Steps within each phase

| Phase | Steps |
|---|---|
| Setup | `configure`: `sdlc.config.json`, `AGENTS.md`, CI gate, ignore rules on `chore/setup` · `verify`: files, submodule pin, permission, merge method, required check, tracker labels |
| Product | `proposal`: problem with evidence, 2–4 options (`OPT-`) screened and compared, one chosen · `prd`: goals `G-`, journeys `UJ-`, requirements `REQ-`, quality `QR-`, constraints `CON-`, metrics `SC-` · `catalog`: outcome-shaped features `FEAT-`, coverage, dependencies, order · `check` |
| Architect | `domain`: language, invariants `INV-`, Blueprint set · `system`: drivers `DRV-`, ADRs, quality scenarios `QS-`, fitness functions `FF-` · `stack`: choices `STK-` with ≥ 2 candidates · `data` · `ui`: tokens, component states, prototype · `conventions`: rules `CV-` · `tests`: checks `CHK-`, final blueprint check |
| Scaffold | `runtime`: layout, toolchain, services, verified commands · `tests`: harness per scaffold obligation, deliberate failure fails, restore passes · `ci`: verify job and PR-time `CHK-`s in CI, secret and dependency scans, required checks read back, enforcement proof on the draft PR, **owner approves and merges** |
| Spec | `behavior`: `BR-`, `FR-`, `NFR-`, Gherkin `AC-` with layer tags `@api @data @ui` · `api`: AC → operation → status and error type · `data`: AC → entity, invariants, concurrency, rollout · `ui`: AC → screen and state, state matrix, copy, accessibility · `check` |
| Plan | Tracker: `local` (`tickets.md` only) or `github` (one issue per ticket, labels follow State, closed after verified delivery), set in *Project settings* · `design`: `design.md` Proposed, linked to the spec set, with test budget · `review`: design review rounds, **owner approval** · `tickets`: `FEAT-NNN-TNN` vertical slices in `tickets.md`, each with a State (`READY`/`BLOCKED` → `IN-PROGRESS` → `IN-REVIEW` → `DONE`, or `CANCELLED`) that the validators check against evidence |
| Build | `prepare`: reuse inventory, test plan, **owner confirms** · `run`: Red → Green → Refactor per plan item, layer conformance, `simplify` · `check`: requirement matrix, sensitivity review, final gate at a recorded SHA |
| Review | `assess`: requirement matrix with code and test evidence, API/data/UI conformance, coverage of every review axis, browser evidence, findings by class and verified by a second pass, reviewed SHA, verdict, **owner confirms** → `reviews/<ID>-<sha7>.md`; again as a delta after each fix |
| Ship | `pr`: branch `<type>/<ITEM-ID>-<slug>`, commits `… [<ITEM-ID>]`, PR linking the bound review record · `merge`: only the exact PR and head the owner authorized, `--match-head-commit`, never `--auto`/`--admin` · `accept`: `acceptance.md`, every AC → merged code → passing test on main, **owner accepts**, merged by its own PR · `release`: expose through design §13's mechanism, only the authorized target and revision |

### Working with a step

1. **Invoke** one step. The agent answers with `BEGIN /sdlc:…` (then `DURING` while the step is open). It checks its prerequisites; if one is missing it stops and names the step that produces it. A session has one open step at a time.
2. **Review** the candidate at the gate: the files, what it decides, coverage, checks that ran (passed / failed / skipped / not run) and open decisions.
3. **Approve** in words. Approval is recorded only in the artifact's `Status:` line (or the design header). It never authorizes a merge, a deploy or a migration on real data.
4. **Merge** what the next phase depends on. Approvals count only once merged: the architect, scaffold, spec and build entry checks read the default branch on the remote (`check-baseline.mjs`), not your working tree. Branches: `docs/product`, `docs/architecture`, `chore/scaffold`, `docs/FEAT-NNN-<slug>` (spec set, design, tickets), `<type>/<ITEM-ID>-<slug>` (build → review → PR), `docs/accept-FEAT-NNN`.
5. **Close** the step by sending `END /sdlc:<phase> [<ID>] <step>`; only you can. The agent finishes what was approved and prints the exit report. **Continue** with its `Next` command when you choose to; `/sdlc:handoff` saves an open step to `.sdlc/HANDOFF.md` for another session. An approved artifact is frozen; changing it later is an amendment at its owning step, and everything citing a changed ID returns to Draft.

The step contract, gate format and amendment rules are in [`workflow-control.md`](plugins/sdlc/references/workflow-control.md); IDs and coverage rules in [`ids-and-traceability.md`](plugins/sdlc/references/ids-and-traceability.md); file locations in [`artifact-layout.md`](plugins/sdlc/references/artifact-layout.md).

### Lanes

Every task is put in a lane first ([Lanes and Stages](plugins/sdlc/references/lanes-and-stages.md#1-classify-pick-a-lane)).

- **Lane B**: features and any change to contracts, data, security, concurrency, architecture or behavior. It goes through the workflow above.
- **Lane A**: a small change inside merged scope (docs, test fixes, small maintenance). Call the capability skills directly: `/sdlc:implement <change>` → `/sdlc:verify` → `/sdlc:review <branch> assess` (optional for docs-only changes) → `/sdlc:ship <branch> pr`. A bug starts with `/sdlc:diagnose <symptom>`.

Review findings have three classes: **Blocker**, **Should fix**, **Deferred** ([Lanes and Stages §5](plugins/sdlc/references/lanes-and-stages.md#5-finding-classes)). The references are the rules, the project's `AGENTS.md` supplies its settings, and skills say how to do one step.

## Capability skills

Workflow steps run named parts of these skills. Each can also be called on its own, e.g. `/sdlc:tdd <behavior>`.

| Skill | Call it on its own to… | Run by |
|---|---|---|
| `grill` | be questioned in rounds until every decision is settled | product, spec behavior |
| `sign-off` | frame one consequential decision for the owner | any gate |
| `domain-modeling` | settle a term, lifecycle, invariant or ownership question | architect domain, spec |
| `api-contract-design` | design or review an interface: methods, status codes, errors, compatibility | architect, spec api |
| `database` | design a data model from scratch | architect data, spec data, plan design |
| `data-impact` | measure a change against existing stored data | spec data, architect data |
| `frontend-ui-design` | design screens, states, accessibility, responsive layout | architect ui, spec ui, plan, build |
| `ui-ux-pro-max` *(imported)* | research styles, palettes, typography, UX rules | frontend-ui-design, architect ui, spec ui |
| `ui-styling` *(imported)* | implement with Tailwind CSS / shadcn/ui | frontend-ui-design, build run |
| `design` | design a change: interfaces, failure behavior, test budget | plan design |
| `to-tickets` | split approved work into vertical tickets | plan tickets |
| `implement` | do a lane A change, or a whole slice in one go | build |
| `clean-code` | survey the codebase for reuse and write readable code | implement, build |
| `tdd` | write a test plan, then Red → Green → Refactor | implement, build |
| `simplify` | clean up touched code without changing behavior | implement, build run |
| `verify` | run checks and report real evidence with the SHA | build check, ship accept |
| `diagnose` | reproduce and fix a hard bug, flaky test or slowness | lane A, build run |
| `code-review` | review a change or document against the spec set (read-only) | plan review, review assess |
| `security-review` | trace untrusted values through a change and check the controls (read-only) | review assess, build check |
| `browser-check` | see the changed screens rendered: states, viewports, keyboard, accessibility | build check, review assess, ship accept |
| `pr` | open or update a PR without merging | ship pr, lane A |
| `handoff` | carry state to a new session | any time |

## Traceability and validators

```
OPT ─► G / UJ / REQ / QR / CON ─► FEAT ─► DRV ─► ADR / STK ─► QS / FF ─► CHK        (once per project)
REQ / UJ ─► FR / BR / NFR ─► AC ─► operation / data change / screen ─► test ─► review record ─► acceptance record   (per feature)
```

```bash
node tools/sdlc-kit/plugins/sdlc/scripts/check-foundation.mjs .                       # before each product/architect/scaffold gate
node tools/sdlc-kit/plugins/sdlc/scripts/check-foundation.mjs --complete .            # at /sdlc:architect tests
node tools/sdlc-kit/plugins/sdlc/scripts/check-spec.mjs docs/features                 # before each spec gate
node tools/sdlc-kit/plugins/sdlc/scripts/check-spec.mjs --complete docs/features/FEAT-003-x   # at /sdlc:spec FEAT-003 check
node tools/sdlc-kit/plugins/sdlc/scripts/check-evidence.mjs .                         # review and acceptance records
node tools/sdlc-kit/plugins/sdlc/scripts/check-status.mjs .                           # ticket states vs evidence; each feature's stage
node tools/sdlc-kit/plugins/sdlc/scripts/check-baseline.mjs --item FEAT-003-T02 .     # entry check on origin/main (also --blueprint, or none for spec)
node tools/sdlc-kit/plugins/sdlc/scripts/check-tracker.mjs .                          # github tracker: issues match tickets.md (needs gh)
node tools/sdlc-kit/plugins/sdlc/scripts/check-lane.mjs --base origin/main --head HEAD --branch fix/x --body-file pr.md .   # lane A stays lane A (CI runs it on PRs)
node tools/sdlc-kit/plugins/sdlc/scripts/check-setup.mjs --remote .                   # config, templates, submodule, GitHub settings (needs gh)
node tools/sdlc-kit/plugins/sdlc/scripts/check-artifacts.mjs .                        # all of them, over every feature: what CI runs
```

Worked examples: a project in [`tests/fixtures/project/`](tests/fixtures/project/) and a feature in [`tests/fixtures/features/FEAT-001-password-reset/`](tests/fixtures/features/FEAT-001-password-reset/).

### CI gate

The validators above only run when a step calls them. The CI gate runs them on every pull request, merge-queue group and push to the default branch, so a document that breaks traceability cannot merge unnoticed.

- **What it runs:** `check-artifacts.mjs`, which runs `check-foundation.mjs` once `docs/` exists, and `check-spec.mjs`, `check-evidence.mjs` (review and acceptance records) and `check-status.mjs` (ticket states against that evidence) on every `FEAT-NNN-*` folder under the features root (`featuresRoot` in `sdlc.config.json`, default `docs/features`; `SDLC_FEATURES_ROOT` overrides it). Drafts pass; the `--complete` checks stay with `/sdlc:architect tests` and `/sdlc:spec <FEAT> check`. A new project with no `docs/` passes and says what it skipped. A feature folder without `spec.md`, or a configured features root that does not exist, fails.
- **Review binding (pull requests only):** a `docs/…` branch (foundation, `docs/FEAT-NNN-<slug>`, `docs/accept-FEAT-NNN`) needs no review record but may change nothing outside `docs/`. For any other branch named after an item (`feat/FEAT-003-T02-…`), or one that adds a review record, the item's latest review record must say *ready for PR*, its reviewed SHA must be an ancestor of the PR head, and every commit since may only add evidence records. Anything else (more code, a merge of `main`, a rebase) needs a delta review or an owner waiver record. Records must be `Format: 2` and form an unbroken chain back to a full review from the merge base; a delta answers every earlier Blocker and Should fix; and a range that touches security paths or UI files must have checked that axis. The workflow checks out the PR head with full history for this. After a squash merge the reviewed SHAs are gone from `main`, so push and merge-queue runs check the records' format only. Locally: `check-artifacts.mjs --base origin/main --head HEAD --branch "$(git branch --show-current)" .`
- **Which rules:** those of the sdlc-kit commit the project pins as a submodule. No separate version to keep in step.
- **Enforcement:** copy [`templates/workflows/sdlc-artifacts.yml`](templates/workflows/sdlc-artifacts.yml) to `.github/workflows/`, then in **Settings → Rules → Rulesets** require the status check **SDLC Artifacts Gate** on the default branch (enable *merge queue* there too if you use one; the workflow already listens to `merge_group`). A gate that is not required is only advice.
- **Private sdlc-kit repository:** the default step fetches the submodule without credentials. For a private repository, follow the comment in the workflow: check out with `submodules: true` and a read-only `SDLC_KIT_TOKEN` secret.
- The workflow has no path filters on purpose (a required check that does not run cannot prove anything), pins `actions/checkout` to a commit SHA and grants `contents: read` only. Errors appear as annotations on the PR and in the job summary.

## Guard (`guard-actions.mjs`)

The hook ships with the plugin, so a project needs no extra configuration. It splits a command into the commands that actually run (it understands quotes, `&&`, `|`, heredocs, `npx`, `pnpm exec`, `VAR=x`, `bash -c`, `"$(…)"`, and wrappers such as `sudo -u me`, `timeout 60`, `rtk`), so a commit message or a `grep` that merely *mentions* `git push --force` is not blocked by mistake.

| Action | Result |
|---|---|
| `git push --force`, `-f`, `+refspec` | **Deny** |
| Push to a protected branch (`main`, `master`, `develop`, `production`, `staging`, `release/*`…), bare `git push` on a protected branch or when the branch cannot be determined, `--force-with-lease`, `--delete`, `--tags`, `--mirror`, `--all`, push to a `heroku`/`dokku` remote | Ask |
| Push to an ordinary branch (`git push -u origin feat/x`, `git push` while on `feat/x`) | Allow |
| `gh pr merge` without `--match-head-commit <40-hex SHA>`, or with `--auto` / `--admin` | **Deny** |
| `gh pr merge … --match-head-commit <SHA>` | Ask |
| Merging a PR through `gh api` (REST or GraphQL) | **Deny** |
| `gh release create/edit/delete/upload`, `gh workflow run/enable/disable`, `gh repo delete/archive/rename/edit`; `gh api` deletes and writes to refs, merges, releases, dispatches or rulesets | Ask |
| `git reset --hard`, `git clean -f` (not with `-n`) | Ask |
| `terraform`/`tofu` `apply/destroy`, `pulumi up/destroy`, `helm install/upgrade/uninstall`, `kubectl apply/delete/scale…` (not with `--dry-run`) | Ask |
| `supabase db reset`, `supabase db push` (not with `--local`), hosted functions/projects/secrets changes | Ask |
| `prisma migrate reset/deploy/resolve`, `db push --accept-data-loss`, `db execute`; ORM commands with `drop/reset/rollback/undo/flush…` | Ask |
| `prisma migrate dev/status/diff`, `generate`, `db push`, `npm run seed`, `db:migrate`, `db:seed` | Allow |
| Any DB/seed/migrate command mentioning `prod`/`production`/`staging` or pointing at a non-local host | Ask |
| `DROP DATABASE/TABLE`, `TRUNCATE`, `DELETE FROM` without `WHERE` (through `psql`, `mysql`, `sqlite3`…, as an argument, heredoc or `echo … \|`) | Ask |
| Deploy/publish: `vercel`, `wrangler`, `netlify`, `firebase`, `fly`, `railway`, `render`, `heroku` (release commands), `npm run deploy/release/publish`, `npm publish` | Ask |
| `docker volume prune/rm`, `docker system prune --volumes`, `docker compose down -v` | Ask |
| `docker system prune` (without `--volumes`), other `docker compose …` | Allow |

Change the protected branch list with an environment variable (comma-separated, a trailing `*` is supported): `SDLC_PROTECTED_BRANCHES="main,release/*"`.

This is an extra layer of defence, **not** a security boundary: indirect scripts, other tools and hand-typed commands still need controls in the repo or environment. "Do not commit, push, create a PR, merge or deploy unless the owner asked" remains a rule (`AGENTS.md` guardrails, [Git Publication](plugins/sdlc/references/git-publication.md)); the hook is only a backstop. The hook cannot stop reads of `.env`, so the `Read(./.env)` ban is in `templates/settings.json`.

## What is inside

```
.claude-plugin/marketplace.json   the repo root is a marketplace (name: sdlc-kit)
plugins/sdlc/
  skills/        workflow: guide setup product architect scaffold spec plan build review ship
                 capability: grill sign-off domain-modeling api-contract-design database data-impact
                   frontend-ui-design design to-tickets implement clean-code tdd simplify verify
                   diagnose code-review pr handoff
                 security-review browser-check
                 imported: ui-ux-pro-max ui-styling (see Imported skills)
  references/    the process: lanes and stages, workflow control, git publication, work items and evidence,
                 project content, IDs and traceability, artifact layout, writing AGENTS.md
  schemas/       sdlc.config.schema.json
  scripts/       init-project.mjs, check-setup.mjs, config.mjs (sdlc.config.json), check-foundation.mjs, check-spec.mjs, check-evidence.mjs, check-status.mjs, check-artifacts.mjs (all, for CI), check-baseline.mjs (entry checks on origin/main), check-tracker.mjs (GitHub issues vs tickets.md), check-lane.mjs (stage 0 on the PR: lane A stays lane A)
  hooks/         guard-actions.mjs + hooks.json (PreToolUse for Bash)
templates/       sdlc.config.json, AGENTS.md, AGENTS.scoped.md, CLAUDE.md, settings.json,
                 pull_request_template.md, test-strategy.md, workflows/ (sdlc-artifacts.yml, security.yml) to copy into a project
.github/         this repository's own CI (npm test on Node 18 and 22)
.agents/         verbatim mirror of the skills (+ index README) and references, to browse the workflow
tests/           guard, validators (with worked examples in tests/fixtures/), mirror and link tests
```

The skill index for browsing is [`.agents/skills/README.md`](.agents/skills/README.md). Claude Code does not read that folder.

## Developing this repo

```bash
npm test      # guard, validators, mirror and link tests (Node >= 18, nothing to install)
claude plugin validate .
claude plugin validate ./plugins/sdlc
```

Rules:
- Everything in this repository is written in English. A project chooses its own language in its `AGENTS.md`.
- The canonical copy of the skills is `plugins/sdlc/skills/` and of the shared references `plugins/sdlc/references/`. Edit there, then copy (`cp -R plugins/sdlc/skills/. .agents/skills/ && cp -R plugins/sdlc/references/. .agents/references/`, keeping the mirror's `README.md`); `npm test` fails if they differ.
- Workflow skills route; capability skills hold the method. A workflow step names the sections it runs instead of restating them.
- When an artifact format changes, update its template (`skills/*/assets/`), the validator that parses it, its tests and the example fixture (`tests/fixtures/`) together.
- Skills and agents must stay **generic**: no project names, business IDs, paths, deadlines or specific stacks in `plugins/sdlc/`. Those belong in the project's `AGENTS.md`.
- When plugin behavior changes, bump `version` in `plugins/sdlc/.claude-plugin/plugin.json` and tag it.
- When a rule in `guard-actions.mjs` changes, add cases to `tests/guard-actions.test.mjs` in both directions (allow and ask/deny).

## Imported skills and licences

sdlc-kit itself is under the [MIT License](LICENSE); imported and adapted skills keep their own licences.

| Skill | Upstream | Revision | Licence | Used for |
|---|---|---|---|---|
| [ui-ux-pro-max](plugins/sdlc/skills/ui-ux-pro-max/UPSTREAM.md) | nextlevelbuilder/ui-ux-pro-max-skill | `2de1134` | MIT | design research: styles, palettes, type, UX guidelines, stack practices (candidates checked against the project's UI rules) |
| [ui-styling](plugins/sdlc/skills/ui-styling/UPSTREAM.md) | nextlevelbuilder/ui-ux-pro-max-skill | `2de1134` | Apache-2.0 | implementing tokens, theming and accessible components when the stack uses Tailwind CSS / shadcn/ui |

Imported skills keep an `UPSTREAM.md` (source, pinned revision, licence, local changes); do not edit them beyond those changes, and update by re-importing a newer pinned revision. Their scripts need Python 3 (standard library only); `ui-styling`'s scripts call `npx` and change the project, so they run only inside an approved build step.

`plugins/sdlc/skills/{tdd,grill,diagnose,handoff}/` were adapted from [mattpocock/skills](https://github.com/mattpocock/skills), MIT licence (`LICENSE.mattpocock` in each folder).
