# Artifact Layout

Default locations of the documents the workflow reads and writes in a project. The project's `AGENTS.md` (§2 *Canonical documents*) may move any of them; when it does, its paths win. Each document has **one owner**: the step that writes it. Every other step links to it and never restates it.

```
AGENTS.md                         working rules, docs map, scope routing          (owner: human; template from sdlc-kit)
CLAUDE.md                         one line: @AGENTS.md                            (adapter)
docs/
  product/PRD.md                  REQ-, J- IDs, non-goals, quality targets        (owner: product; optional)
  architecture/                   ADRs, system design, tech stack                 (owner: architecture)
  conventions/                    cross-cutting rules, test-strategy.md           (owner: architecture)
  contracts/
    README.md                     layout, entry points, validate/lint commands    (owner: spec api step)
    openapi.yaml                  the editable API contract (or a split layout)    (owner: spec api step)
  data/
    schema baseline               the project's schema source (ORM schema, DDL)    (owner: implementation)
  ui/
    README.md                     global UI rules, tokens, components              (owner: architecture or design system)
  features/
    FEAT-NNN-<slug>/
      spec.md                     behavior, rules, AC, specification set           (owner: spec behavior)
      api.md                      AC→operation coverage, residual semantics        (owner: spec api)
      data-impact.md              baseline, changes, migration intent, checks      (owner: spec data)
      ui.md                       screens, state matrix, AC→screen coverage        (owner: spec ui)
      ui-prototype/               optional HTML/CSS/JS demonstration               (owner: spec ui)
      design.md                   slice design, D-list, test budget, work order    (owner: design)
```

Rules:

- Templates for these files live in the plugin (`skills/spec/assets/`, `templates/`). Copy the template; never invent a new layout for a single feature.
- A feature artifact that does not apply is **not created**. Its absence is explained by the Specification Set table in `spec.md`, not by an empty file.
- Generated files (bundled contracts, generated clients, ORM output) are derived. Edit the source, never the derived file.
- No status, progress, test results or review findings in any of these documents. The only status a document carries is its own `Status:` line.
