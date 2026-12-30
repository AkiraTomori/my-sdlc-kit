# Project Content

What project documents hold, how to write them, and what to read for a task. The project's `AGENTS.md` lists where its documents are; [Artifact Layout](artifact-layout.md) gives the default locations.

## 1. Documentation rules

Documents hold **durable knowledge only**: intent and approved requirements, intended behavior and acceptance criteria, durable design and decisions, architecture, shared contracts, and these working rules.

1. **No status or progress in documents** (unless the owner explicitly asks): progress, completion reports, remaining work, Done/Blocked, bugs, technical debt, results of individual test/CI/performance runs, commit/PR/merge history, session notes. The exceptions are the owner's approval line in a design header, the `Status:` line of each specification artifact, each ticket's State in `tickets.md` (checked against evidence by `check-status.mjs`), and the evidence records below.
2. **Report, don't persist.** Defects, verification outcomes and unfinished work go in the response and the PR. Long-term tracking is an issue, only when authorized, never mirrored in a document.
   **Evidence records** are the one narrow exception: a review record (`reviews/<ITEM>-<sha7>.md`) and the feature's `acceptance.md`. Each records the outcome of a gate the owner confirmed, is bound to a full commit SHA, and is never edited afterwards (a later review is a new file). They are not progress notes: nothing is written into them while work is under way.
3. **Change a document only when its owned content changes:** an approved requirement changes; documented behavior or a contract was wrong and the correction is authorized; an architectural decision changes; or a durable clarification is needed for future work. A defect does not by itself change a requirement.
4. **Owner-only documents** (listed in *Project settings*): agents read and cite them; propose any inconsistency in the response.
5. **One owner per fact.** Find the owner and extend it; link instead of restating.
6. **No journals or trackers.** No progress logs, status dashboards, deferred-finding registers, or new files just because something needs reporting. Evidence records (rule 2) are one file per confirmed gate, not a register.
7. **Open owner questions** live in the document they would change (e.g. an undecided D item in design §3), or in the response when no document owns them.
8. **Be concise.** A proposal never counts as approval.

## 2. Context loading

Load only what the task needs; expand when the last column holds.

| Task | Read | Inspect | Normally skip | Expand when |
|---|---|---|---|---|
| Foundation: product | Everything the owner supplied; earlier approved product documents | Existing product docs and README | Code | A direction or target is undecided: `/sdlc:grill` |
| Foundation: architect | `PRD.md`, `catalog.md`, every approved earlier blueprint document and ADR | Existing toolchain and code, as *observed* | Feature specs | A product gap: amend it on the branch at hand, named at the gate |
| Spec: behavior | Product requirements claimed; glossary; the project's invariants (`AGENTS.md`, domain model); adjacent features' `spec.md` §4–§6 | Current code path only to record observed behavior | Contracts, schema, UI | A term or lifecycle is unclear: domain model or `/sdlc:grill` |
| Spec: api / data / ui | Approved upstream artifacts of the feature; `<docs/contracts>/README.md` / schema source / `<docs/ui>/README.md` | Existing operations, schema and screens the feature touches | Unrelated features | An upstream artifact is wrong: amend it on the branch at hand, named at the gate |
| Bug fix, flaky test | The failing test; the related `design.md` §4, §6; conventions; the issue | Failing code path, log or trace | Product documents, other features | The fix changes behavior, a contract or the schema (then lane B) |
| UI change | `docs/ui/README.md`; frontend conventions; `design.md` §6, §8 | Feature folder, tests, locales | Backend conventions | New screen or flow: read `spec.md` |
| Backend change | Backend conventions; `design.md` §4–§7; invariants | Module, contracts, migrations, tests | UI documents | Data semantics change: ADRs and target schema |
| Design or design review | `spec.md`; invariants; ADRs; `patterns.md` when it exists; cited earlier designs | Code of the modules touched | Unrelated features | Sources conflict: stop and report |
| Slice implementation | Approved `design.md` §1–§14; conventions | Code and tests named in §7, §8, §10, §14 | Other features | The design has a gap or contradiction: ask the owner |
| Writing or changing tests | Test strategy; test conventions | Existing tests (grep criterion ID, error code), helpers, fixtures | Other features' designs | New file, helper or E2E step: justify it against the test budget |
| PR preparation | `design.md` §1, §2, §12; [Lanes and Stages](lanes-and-stages.md) stages 8–10; PR template | `git diff <base>...HEAD`, verify evidence, review output | Product documents | — |

## 3. Writing for the reader

- State what the reader needs to understand, decide, do or verify. Use ordered lists for sequences, tables for compact comparisons and prose for context. Follow the owning template where it defines a structure.
- Use stable IDs and the glossary's terms. Separate verified facts, decisions, assumptions and open questions.
- Write documents in the documentation language and talk in the conversation language from *Project settings*. Keep IDs, file names, commands and API names literal.
- Link with document-relative paths; never paste another document's text to make a reference self-explanatory.
