# Step: ui

**Produces:** `docs/features/FEAT-NNN-<slug>/ui.md` from [ui-template.md](../assets/ui-template.md), and `ui-prototype/` (a static HTML/CSS/JS demonstration with its README from [ui-prototype-template.md](../assets/ui-prototype-template.md)). Every feature whose `ui` step applies has a prototype.
**Owns:** the feature's screens and flows, the state of each screen for each relevant AC, interaction and focus behavior, copy keys, accessibility and responsive rules specific to this feature.
**Does not own:** the global design system (tokens, shared components, layout grid), behavior (`spec.md`), payloads (`api.md`), or production components.

## 1. Entry check

- [ ] `spec.md` is **Approved**.
- [ ] `api.md` is **Approved** if `api` is *Required*, and `data-impact.md` is **Approved** if `data` is *Required*.
- [ ] `spec.md` §11 marks `ui` *Required*. If *Not applicable*, report the recorded basis, create nothing, and give `Next`.

## 2. Read set

**Must read**
- `spec.md`: §3 actors and flow, §6 transitions, §7 accessibility or performance requirements, every scenario tagged `@ui`.
- `api.md` §3 Coverage and §4 errors: every error type a screen must present.
- The project's global UI document and token source (from *Project records*), and its frontend conventions.
- [frontend-ui-design](../../frontend-ui-design/SKILL.md), [state-matrix.md](../../frontend-ui-design/references/state-matrix.md) and [accessibility.md](../../frontend-ui-design/references/accessibility.md).

**Read when**
- A flow, state or component question is not answered by the global UI document → a focused [ui-ux-pro-max](../../ui-ux-pro-max/SKILL.md) search (`--domain ux` or the component's domain, 2–5 terms). Apply only what fits the approved global rules; cite the guideline in `ui.md`.
- The prototype uses the project's Tailwind/shadcn setup → [ui-styling](../../ui-styling/SKILL.md) references, to match tokens and components.
- A flow enters or leaves a screen owned by another feature → that feature's `ui.md`. Link it; do not redefine it.
- The project has no global UI document → stop and record an `OD`: global foundations are not decided inside one feature.
- Building the prototype (§4 step 7) → the project's frontend tooling, only to match tokens.

## 3. Applicability

Applies exactly when at least one AC carries `@ui`.

## 4. Procedure

1. **Screens and flow (§2).** List each screen or dialog the feature adds or changes, its route or entry point, which actor reaches it and how. Draw the flow between them as a list or a Mermaid diagram, including where the flow returns after success, cancel and failure.
2. **State matrix (§3).** For every screen, fill the state matrix from [state-matrix.md](../../frontend-ui-design/references/state-matrix.md): initial, loading, empty, partial, success, validation error, each server error type from `api.md` §4, permission denied, offline or timeout, conflict, and disabled, where relevant. Each state says what the actor sees, what they can do, and where focus goes. A state that cannot occur is marked `n/a` with the reason.
3. **Coverage (§4).** For every `@ui` AC, one row: the AC, the screen(s), the state(s) that show its outcome, and the copy key of any message. Every refusal in an `@ui` scenario must have a visible state.
4. **Interaction rules (§5).** Form validation timing (on blur, on submit), what is preserved after an error, double-submit protection, optimistic updates and how they roll back, keyboard shortcuts, navigation guards for unsaved changes.
5. **Copy and localisation (§6).** Every user-visible string as a key with its source-language text, including errors. Note long-text and plural cases for each required locale.
6. **Accessibility and responsive behavior (§7).** Apply [accessibility.md](../../frontend-ui-design/references/accessibility.md) to this feature: landmarks and headings, labels, focus order and focus return, announcements for async results, contrast exceptions, target sizes. Breakpoint behavior for each screen at the project's supported viewports.
7. **Prototype (required).** Build `ui-prototype/index.html`: static HTML/CSS/JS, synthetic data, a scenario switcher that shows every state in §3 for every screen in §2, and the project's tokens. Write `ui-prototype/README.md` from the [template](../assets/ui-prototype-template.md): how to open it, the states per screen, and the *Browser check* table. Open it in a real browser at each supported viewport and check keyboard navigation and focus return; record one row per viewport with the states viewed and the date. A row is written only for what was actually viewed; without a browser tool the step stops and asks the owner to view it. A prototype is design evidence, never production code. Link it from the `Prototype:` header of `ui.md`.
8. **Validate.** Run `check-spec.mjs`. Read the template's checklist line by line.

## 5. Self-check

- [ ] Every `@ui` AC appears in the Coverage table with a screen and a state.
- [ ] Every error type in `api.md` §4 that can reach a screen has a state with copy.
- [ ] Every screen has its state matrix filled, with `n/a` reasons where a state cannot occur.
- [ ] Every state says where focus goes.
- [ ] Every string is a copy key; no hard-coded text in the coverage or states.
- [ ] No new token, colour, spacing scale or shared component is defined here; needs for one are recorded as an `OD` against the global UI document.
- [ ] Screens owned by other features are linked, not redefined.
- [ ] `ui-prototype/index.html` exists; every state in §3 is reachable from its scenario switcher.
- [ ] The README's *Browser check* has one row per supported viewport, each actually viewed, with keyboard and focus checked and a date.
- [ ] `check-spec.mjs` passes for this folder, or its absence is reported.

## 6. Gate

Present `ui.md`, the prototype's run instructions and the *Browser check* table (the owner opens the prototype to approve). Under **Coverage**, show AC → screen → state. On approval, set `Status: Approved YYYY-MM-DD (<owner>)`.

**Next:** `check`.
