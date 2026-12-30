# Step: runtime

**Produces:** the codebase layout, a runtime that builds and starts, the development and test services, and `docs/environment.md` §1 *Layout*, §2 *Commands* (setup, run, inner loop, verify) and §3 *Services*, in Draft.
**Owns:** folders per unit, package and build configuration, environment variables (names only; values live in `.env`), local services and how they start.
**Does not own:** tool and version choices (tech stack), module boundaries (system design), test harnesses (`tests` step), CI (`ci` step).

## 1. Entry check

- [ ] Every foundation document is **Approved and merged**: `check-baseline.mjs --blueprint <project-root>` exits 0 ([Git Publication §1](../../../references/git-publication.md#1-branches-and-the-merged-baseline)); exit 3 makes this step *blocked*.
- [ ] Work is on `chore/scaffold`, branched from the refreshed default branch (record its SHA as `Base`).

## 2. Read set

**Must read**
- `system-design.md` (building blocks, deployment view), `tech-stack.md` (every `STK-` with its version), the ADRs they cite.
- `docs/conventions/*.md` (folder, naming, configuration rules).
- `database-design.md` when it exists.
- The existing repository: what already builds, runs or is configured.

**Read when**
- The system design names more than one unit → [Instructions Authoring](../../../references/instructions-authoring.md) for scoped `AGENTS.md` files.

## 3. Applicability

Always applies. On an existing codebase, record what is there and change only what the blueprint requires and is missing.

## 4. Procedure

1. **Layout.** One folder per unit from the building blocks, named per the conventions. Add a scoped `AGENTS.md` (from `<plugin>/templates/AGENTS.scoped.md`) only where a unit has rules of its own.
2. **Runtime.** Toolchain and dependencies at the versions in `tech-stack.md`, lockfiles committed, the smallest code that proves each unit starts (a health endpoint, an empty page). Environment variables are documented by name in `.env.example`; `.env` stays ignored.
3. **Services.** Development and test services from the blueprint (database, queue, mail catcher…), each with one start command and an isolation rule for tests. A schema baseline only as `database-design.md` defines it; no feature tables.
4. **Commands.** Run each command on a clean checkout: setup, run, inner loop (one file), verify (the final gate: build, lint, typecheck and tests as they exist now). Record command, SHA and result in §2. A command that has not run is not recorded.
5. **Instructions.** Fill the settings this step settles: in `sdlc.config.json`, `codeFolders`, `laneBPaths` (the schema, migration and contract folders just created), `securityPaths` and `uiPaths`; in `AGENTS.md`, spike scripts; and link `docs/environment.md` in *Project records*; commands live there, not in `AGENTS.md`.

## 5. Self-check

- [ ] Every building block has a folder; no folder exists without one.
- [ ] Every tool and version matches `tech-stack.md`.
- [ ] Every command in §2 ran on a clean checkout at the recorded SHA and passed.
- [ ] No secret in the repository, the commands or `environment.md`.
- [ ] No product behavior beyond what proves the runtime.
- [ ] `check-foundation.mjs` has run; its warnings for `environment.md` are fixed or listed at the gate (gaps in §4–§6 are reported as INFO until later steps).

## 6. Gate

Present the layout, the commands with their results, the services and the `AGENTS.md` changes, with the commits on `chore/scaffold`. The owner **confirms** the runtime; `environment.md` stays Draft (it is approved as a whole at the `ci` step).

**Next:** `/sdlc:scaffold tests`
