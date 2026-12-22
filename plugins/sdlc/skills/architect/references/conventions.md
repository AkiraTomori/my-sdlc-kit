# Step: conventions

**Produces:** one or more `docs/conventions/<concern>.md` from [convention-template.md](../assets/convention-template.md), for example `shared.md`, `backend.md`, `frontend.md`, `api.md`, `data.md`, `security.md`, `git.md`.
**Owns:** engineering rules that apply across features: naming and structure, module boundaries and dependency direction, error handling, logging, configuration and secrets, API style, data access, security practices, Git and commit format; and how each rule is enforced.
**Does not own:** decisions already owned by an ADR or foundation document (link them), test policy (`tests`), commands (scaffold).

## 1. Entry check

- [ ] `tech-stack.md` and every Required earlier step are **Approved**. Not needed when the step only writes or revises `patterns.md`: follow [patterns.md](patterns.md) instead of the sections below.

## 2. Read set

**Must read**
- `system-design.md` §4 dependency rules and §7 crosscutting decisions; the ADRs.
- `tech-stack.md`; `database-design.md` and `docs/ui/README.md` when they exist.
- Existing linters, formatters and their configuration in the repository, if any.

**Read when**
- An interface convention is needed → [api-contract-design](../../api-contract-design/SKILL.md) and its references, to adopt them as project rules.

## 3. Applicability

Always applies.

## 4. Procedure

1. **Choose files.** One file per concern with a different audience or enforcement. Merge small related concerns. No empty files.
2. **Write rules (`CV-<AREA>-NN`).** Each rule has scope, the rule in imperative form, a short reason when it is not obvious, exceptions, and **Enforced by:** a named tool rule, a review checklist item or a test. "Enforced by: review" is allowed but must be explicit.
3. **Prefer the ecosystem default.** Adopt the framework's and formatter's conventions; write a rule only for a project choice or a deviation, with the reason.
4. **Link, don't restate.** When an ADR, the system design, the data design or the UI README owns a decision, the convention links it.
5. **Patterns are optional.** `patterns.md` names which existing code to imitate; write it only under the conditions in [patterns.md](patterns.md), never for a codebase that has no competing examples yet.
6. **Open choices go to the owner** with a recommendation; significant ones become ADRs.

## 5. Self-check

- [ ] Every rule has an ID, scope and an enforcement method.
- [ ] No rule contradicts an ADR or foundation document; overlapping files do not conflict.
- [ ] Dependency rules from the system design are present and enforceable.
- [ ] No command or tool configuration is claimed to exist unless it does (scaffold sets them up).
- [ ] `check-foundation.mjs` passes, or its absence is reported.

## 6. Gate

Present the convention files and any new ADRs. On approval, set each file's `Status: Approved YYYY-MM-DD (<owner>)`.

**Next:** `tests`.
