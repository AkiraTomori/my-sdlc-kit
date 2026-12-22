# Workflow Map

## 1. Command grammar

```
/sdlc:<phase> [<ID>] <step>        a workflow step (gated, manual)
/sdlc:<skill> <scope>              a capability skill, called on its own
```

- `<phase>` is one of `setup`, `product`, `architect`, `scaffold`, `spec`, `plan`, `build`, `review`, `ship`. `guide` takes a question.
- `<ID>` is a feature `FEAT-NNN`, a ticket `FEAT-NNN-TNN`, or (review and ship, lane A) a branch. `setup`, `product`, `architect` and `scaffold` take no ID.
- One invocation runs one step. Every step ends with an exit report whose `Next` line names exactly one command, which is **not** run for you.

## 2. Phases

```
product ──► architect ──► scaffold ──► spec ──► plan ──► build ──► review ──► ship pr ──► (owner merges)
(once per project)                     (per feature, in catalog order)  ▲         │                   │
                                                                        └─────────┘                   ▼
                                                                  Blockers: build run      ship accept ──► next feature's spec
```

| Phase | Invocation | Steps, in order | Main result |
|---|---|---|---|
| Setup | `/sdlc:setup <step>` | `configure` → `verify` (someone joining: only `verify`) | `sdlc.config.json`, instructions and the CI gate, checked against GitHub |
| Product | `/sdlc:product <step>` | `proposal` → `prd` → `catalog` (`check`) | chosen direction, PRD, feature catalog |
| Architect | `/sdlc:architect <step>` | `domain` → `system`* → `stack` → `data`* → `ui`* → `conventions` → `tests` | blueprint, ADRs, UI prototype, test strategy |
| Scaffold | `/sdlc:scaffold <step>` | `runtime` → `tests` → `ci` | runnable codebase, proven harnesses, required CI (verify, secret and dependency scans) with an enforcement proof; `docs/environment.md`; scaffold PR merged |
| Spec | `/sdlc:spec <FEAT> <step>` | `behavior` → `api`* → `data`* → `ui`* → `check` | spec set with traceable IDs |
| Plan | `/sdlc:plan <FEAT> <step>` | `strategy` → `review` → `tickets` | approved strategy (`design.md`) and tickets |
| Build | `/sdlc:build <FEAT\|TICKET> <step>` | `prepare` → `run` → `check` | reuse inventory, test plan, test-first code, verification |
| Review | `/sdlc:review <FEAT\|TICKET\|branch> assess` | `assess` (again after every fix, as a delta) | requirement matrix, review coverage, browser evidence, verified findings, verdict; review record `reviews/<ID>-<sha7>.md` bound to the reviewed SHA |
| Ship | `/sdlc:ship <FEAT\|TICKET\|branch> <step>` | `pr` → `merge` (only the exact head the owner authorizes, or the owner merges); per feature `accept` → `release` | PR merged at its approved head; `acceptance.md`, merged by its own PR; exposure only to the authorized target and revision |

\* applies only when recorded as Required (architect: Blueprint set; spec: Specification set).

## 3. How a step runs

Every workflow step follows the same contract ([Workflow Control](../../../references/workflow-control.md)): **entry check → read set → applicability → work → self-check → gate**, then the exit report. Approval is recorded only after the owner says so, in the artifact's `Status:` line (or the design header). Approval never authorizes a merge, deploy or migration on real data.

## 4. Lanes

- **Lane B** (features, contracts, data, security, concurrency, architecture, new behavior): the phases above.
- **Lane A** (small change inside merged scope: docs, test fixes, small maintenance), only after the [classification checklist](../../../references/lanes-and-stages.md#1-classify-pick-a-lane) answers *no* to every trigger and, when code folders change, the owner confirms the lane: call capability skills directly, e.g. `/sdlc:implement <change>` → `/sdlc:verify` → `/sdlc:review <branch> assess` (optional for docs-only) → `/sdlc:ship <branch> pr` (or `/sdlc:pr`). Bugs start with `/sdlc:diagnose <symptom>`.

## 5. Capability skills (callable on their own)

| Skill | Use on its own when | Used by |
|---|---|---|
| `grill` | an idea is vague; settle decisions by rounds of questions | product proposal/prd, spec behavior |
| `sign-off` | one consequential decision needs framing | any gate |
| `domain-modeling` | a term, lifecycle, invariant or ownership is unclear | architect domain, spec behavior/data |
| `api-contract-design` | designing or reviewing an interface | architect system/conventions, spec api |
| `database` | designing a data model from scratch | architect data, spec data, plan design |
| `data-impact` | a change touches existing stored data | spec data, architect data |
| `frontend-ui-design` | UI flows, states, accessibility | architect ui, spec ui, plan design, build run |
| `ui-ux-pro-max` (imported) | design research: styles, palettes, UX rules | frontend-ui-design, architect ui, spec ui |
| `ui-styling` (imported) | Tailwind CSS / shadcn/ui implementation | frontend-ui-design, build run |
| `design` | a technical design for a change | plan design |
| `to-tickets` | splitting approved work into vertical tickets | plan tickets |
| `implement` | a lane A change, or a whole slice in one go | build prepare/run/check |
| `clean-code` | writing code: reuse-first survey, readability | implement, build |
| `tdd` | test plan first, then Red–Green–Refactor | implement, build |
| `simplify` | behavior-preserving clean-up of touched code | implement, build run |
| `verify` | run checks and report real evidence | build check, ship accept |
| `diagnose` | hard bug, flaky test, slowness | build run, lane A |
| `code-review` | a read-only review of a change or document against the spec set | plan review, review assess |
| `security-review` | a change touches auth, input, secrets, dependencies or workflows | review assess, build check, lane A |
| `browser-check` | rendered evidence for a UI change: states, viewports, keyboard, accessibility | build check, review assess, ship accept |
| `pr` | open or update a PR without merging | ship pr, lane A |
| `handoff` | the session is ending; carry state to a new one | any time |

## 6. Typical first run

```
/sdlc:setup configure → verify        (owner merges the setup PR)
/sdlc:product proposal → prd → catalog
/sdlc:architect domain → system → stack → data → ui → conventions → tests
/sdlc:scaffold runtime → tests → ci   (owner merges the scaffold PR)
/sdlc:spec FEAT-001 behavior → api → data → ui → check
/sdlc:plan FEAT-001 strategy → review
/sdlc:build FEAT-001 prepare → run → check
/sdlc:review FEAT-001 assess
/sdlc:ship FEAT-001 pr → merge         (merge only with the owner's authorization for that head)
/sdlc:ship FEAT-001 accept
/sdlc:ship FEAT-001 release           (only for the target and revision the owner names)
/sdlc:spec FEAT-002 behavior …
```

Replace IDs with the ones allocated in the project. Skip steps recorded as Not applicable. Use `/sdlc:guide where are we?` to find the next step from the documents' status lines.
