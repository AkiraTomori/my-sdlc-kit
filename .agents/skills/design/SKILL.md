---
name: design
description: Design a selected feature or technical change across user flows, module interfaces, data semantics and failure behavior; use when a project needs a design decision before implementation.
argument-hint: "[feature-or-change]"
---

# Design

**Invocation scope:** $ARGUMENTS. If absent, use only the explicitly requested task; ask when a material boundary is unclear.

In the workflow this skill runs as `/sdlc:plan <FEAT> strategy`, which adds the entry check and closes the step; it can also be called directly.

1. Start with the intended user or system outcome and confirmed scope; discover missing decisions that change behavior. When the feature has an approved specification set (`spec.md`, and `api.md`, `data-impact.md`, `ui.md` where they apply, checked by `/sdlc:spec <FEAT> check`), design **from** it: link those artifacts in the data, contract and frontend sections instead of restating them, and treat any gap or contradiction as an amendment to the owning spec step, not a design decision.
2. Describe meaningful states (initial, loading, empty, success, validation failure, stale/conflict, denied access or recovery) where relevant.
3. Identify data concepts, ownership, invariants, concurrent operations and boundaries without assuming a physical schema too early.
4. Locate cohesive module interfaces and dependencies by responsibility. Prefer small, stable interfaces and avoid speculative pass-through layers.
5. Evaluate alternatives only where trade-offs matter. State recommended choices, assumptions and decisions still owned by the user.
6. Fit the design to the repository's actual architecture, coding conventions and deployment constraints; do not import another project's stack or paths. Search the code for what already does, or almost does, each part of the job ([reuse-first](../clean-code/references/reuse-first.md)), follow the examples `docs/conventions/patterns.md` names when it exists, and open what you found before relying on it. Decide per need: reuse, extend or new, with the reason.
7. When the design is written to a document, use the [design template](assets/design-template.md) (or the project's own layout) and mark it proposed. At minimum state the scope and **non-goals** (the implementation boundary), the mapping to acceptance IDs, the owner decisions with a recommendation and the cost of declining each, the **existing code** the slice builds on, and a **test budget**: for each behavior, its test layer and the existing test to extend or "new".
8. Check slice size before review. Several features plus new infrastructure, independent domains without one shared acceptance journey, more than two review rounds, or a spike that overturns a decision are reasons to discuss splitting with the owner, not hard limits.
9. Only an explicit owner statement approves a design, and an approved design is frozen: later choices and deviations go in the PR, unless the owner asks for the design to be corrected.

Design outcomes can inform a ticket or implementation, but do not silently authorize code changes, migrations or external writes.

**Handoff:** When a useful next step exists, suggest at most one matching skill with its concrete scope; in a host supporting namespaced plugin slash commands, show the exact command. Never auto-run the next skill or infer permission to merge, deploy or change persistent data.
