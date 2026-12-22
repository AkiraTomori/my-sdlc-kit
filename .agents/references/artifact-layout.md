# Artifact Layout

Default locations of the documents the workflow reads and writes in a project. The project's `AGENTS.md` (*Project settings*, *Project records*) may move any of them; when it does, its paths win. Each document has **one owner**: the step that writes it. Every other step links to it and never restates it.

```
sdlc.config.json                  settings that scripts and CI read               (owner: setup; schema in the plugin)
AGENTS.md                         project, settings, records map, scopes          (owner: human; template from sdlc-kit)
CLAUDE.md                         one line: @AGENTS.md                            (adapter)
docs/
  product/
    proposal.md                   problem, options OPT-, chosen direction          (owner: product proposal)
    PRD.md                        G-, UJ-, REQ-, QR-, CON-, SC-, A-, DEP-          (owner: product prd)
  architecture/
    README.md                     index and Blueprint set                          (owner: architect domain)
    domain-model.md               language, areas, INV-                            (owner: architect domain)
    system-design.md              DRV-, building blocks, QS-, FF-                  (owner: architect system)
    tech-stack.md                 STK- choices and versions                        (owner: architect stack)
    database-design.md            data model, integrity, lifecycle                 (owner: architect data)
    decisions/ADR-NNN-<slug>.md   one decision each                                (owner: the step that made it)
  conventions/
    <concern>.md                  CV- rules and their enforcement                  (owner: architect conventions)
    patterns.md                   CV-PAT- rules: which code to imitate, optional   (owner: architect conventions)
    test-strategy.md              test policy and CHK- catalogue                   (owner: architect tests)
  environment.md                  verified commands, harnesses, required CI, proof (owner: scaffold)
  contracts/
    README.md                     layout, entry points, validate/lint commands    (owner: spec api step)
    openapi.yaml                  the editable API contract (or a split layout)    (owner: spec api step)
  data/
    schema baseline               the project's schema source (ORM schema, DDL)    (owner: implementation)
  ui/
    README.md                     global UI rules, components, states              (owner: architect ui)
    tokens.css                    the single source of design tokens               (owner: architect ui)
    prototype/                    browser-checked HTML/CSS/JS demonstration         (owner: architect ui)
  features/
    catalog.md                    FEAT- list, coverage, dependencies, order        (owner: product catalog)
    FEAT-NNN-<slug>/
      spec.md                     behavior, rules, AC, specification set           (owner: spec behavior)
      api.md                      AC→operation coverage, residual semantics        (owner: spec api)
      data-impact.md              baseline, changes, migration intent, checks      (owner: spec data)
      ui.md                       screens, state matrix, AC→screen coverage        (owner: spec ui)
      ui-prototype/               required HTML/CSS/JS demonstration + README      (owner: spec ui)
      design.md                   slice design, D-list, test budget, work order    (owner: plan design/review)
      tickets.md                  FEAT-NNN-TNN tickets, ACs, dependencies, State   (owner: plan tickets; State: build/review/ship)
      reviews/<ITEM>-<sha7>.md    evidence: one confirmed review of one SHA        (owner: review assess)
      acceptance.md               evidence: AC → merged PR → passing test on main  (owner: ship accept)
```

Rules:

- Templates for these files live in the plugin (`skills/spec/assets/`, `templates/`). Copy the template; never invent a new layout for a single feature.
- A feature artifact that does not apply is **not created**. Its absence is explained by the Specification Set table in `spec.md`, not by an empty file.
- Generated files (bundled contracts, generated clients, ORM output) are derived. Edit the source, never the derived file.
- No status, progress, test results or review findings in any of these documents. The only status a document carries is its own `Status:` line, and in `tickets.md` each ticket's State, which the validators check against evidence ([Work Items and Evidence §1](work-items-and-evidence.md#1-work-item-state)).
- **Evidence records** are the one exception: `reviews/*.md` and `acceptance.md`. Each is bound to a commit SHA, written only after the owner confirms at a gate, and never edited (a later review is a new file). They hold the confirmed outcome of a gate, not progress notes; `check-evidence.mjs` validates them.
