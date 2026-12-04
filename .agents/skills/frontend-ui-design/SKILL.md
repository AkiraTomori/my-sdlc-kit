---
name: frontend-ui-design
description: Design or review user interfaces, interaction states, accessibility, localization and responsive composition for any application, using ui-ux-pro-max for design research and ui-styling for Tailwind/shadcn implementation; use when UI detail or UX validation is requested.
argument-hint: "[screen-or-flow]"
---

# Frontend UI Design

**Invocation scope:** $ARGUMENTS. If absent, use only the explicitly requested task; ask when a material boundary is unclear.

## Method

1. Identify the end user's task, current screen context and vocabulary from this product (`PRD.md` journeys, `domain-model.md` language).
2. Read the project's global UI rules first (`docs/ui/README.md`, `tokens.css`). Feature work applies them; it never creates a second palette, type scale or component set.
3. Describe navigation, forms, feedback, focus behavior and every reachable state of each screen using the [state matrix](references/state-matrix.md). A state that cannot occur is marked `n/a` with the reason.
4. Check keyboard access, readable contrast, long labels, required locales and responsive layouts based on the project's actual audiences, using the [accessibility checklist](references/accessibility.md). Report automated and manual checks separately.
5. Reuse established tokens and components. Treat global theme, library or layout changes as explicit decisions for the owner, made through `/sdlc:architect ui` as an amendment.
6. Define the smallest cohesive component and interaction contract, including acceptance references and unresolved choices.

## Tools

| Need | Use | Rule |
|---|---|---|
| A visual direction, palette, type pairing or style for a **new** product or a global redesign | [ui-ux-pro-max](../ui-ux-pro-max/SKILL.md) `--design-system` search with non-sensitive product terms | Results are **candidates**: compare two or three with the brief and present them to the owner. Do not use `--persist` unless the owner asks. |
| A specific UX question (form validation timing, empty states, navigation pattern, focus in dialogs, chart choice) | [ui-ux-pro-max](../ui-ux-pro-max/SKILL.md) with one `--domain` and 2–5 terms | Check the top result fits this product and platform; if not, retry once narrower, then say no verified match. Cite which guideline you applied. |
| Stack-specific UI practice (React, Next.js, Vue…) | [ui-ux-pro-max](../ui-ux-pro-max/SKILL.md) `--stack <stack>` | Only for the stack in `tech-stack.md`. |
| Implementing tokens, responsive layout, themes, accessible components with **Tailwind CSS / shadcn/ui** | [ui-styling](../ui-styling/SKILL.md) and its references | Only when `tech-stack.md` uses them. Its scripts install packages or write config: run them only inside an approved implementation slice. |
| A pre-delivery quality pass on implemented UI | `ui-ux-pro-max` `references/pro-rules.md` checklist, plus the [accessibility checklist](references/accessibility.md) | Report each item as passed, failed or not checked. |

Search output never overrides the PRD, an approved spec or the project's UI README. When it conflicts with them, the approved document wins and the conflict is mentioned if it looks like a real problem.

References and prototypes are design evidence, not automatic authority over product semantics or API contracts. Do not assume a particular framework, locale or repository layout.

**Handoff:** When a useful next step exists, suggest at most one matching skill with its concrete scope; in a host supporting namespaced plugin slash commands, show the exact command. Never auto-run the next skill or infer permission to merge, deploy or change persistent data.
