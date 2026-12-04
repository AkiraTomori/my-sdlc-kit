# Step: ui

**Produces:** in `docs/ui/`:

```
docs/ui/
  README.md        global UI rules, from ui-foundations-template.md
  tokens.css       the single source of design tokens (CSS custom properties)
  prototype/
    index.html     representative screens, scenario switcher
    styles.css     uses tokens.css only
    app.js         scenario switching, theme and language toggles
    data/          synthetic fixtures (when needed)
```

**Owns:** the product's visual direction, design tokens, layout and responsive rules, shared component roles and their states, interaction and focus rules, accessibility target, supported languages and themes, and a **browser-checked prototype** that demonstrates them.
**Does not own:** any feature's screens or acceptance (each feature's `ui.md`), production components.

## 1. Entry check

- [ ] `tech-stack.md` is **Approved** (browser targets, frontend framework), and `database-design.md` if `data` is Required.
- [ ] The Blueprint set marks `ui` *Required*. Otherwise report the basis and give `Next`.

## 2. Read set

**Must read**
- `PRD.md`: §4 users, §5 journeys, §8 accessibility and performance requirements, §9 brand or platform constraints.
- `domain-model.md` §2 (the words the interface must use).
- `tech-stack.md` (browser matrix, frontend framework, component library if chosen).
- [frontend-ui-design](../../frontend-ui-design/SKILL.md), [state-matrix.md](../../frontend-ui-design/references/state-matrix.md), [accessibility.md](../../frontend-ui-design/references/accessibility.md).
- [ui-ux-pro-max](../../ui-ux-pro-max/SKILL.md) for design research; [ui-styling](../../ui-styling/SKILL.md) references when the stack uses Tailwind CSS or shadcn/ui (token naming and theming must map cleanly onto them).

**Read when**
- The owner has brand assets → those, with permission to use them confirmed.

## 3. Applicability

As recorded in the Blueprint set.

## 4. Procedure

1. **Brief (README §1).** Users, their main activities, context of use (device, environment, frequency), tone, constraints. Get the owner to confirm it before designing.
2. **Direction.** Research with [ui-ux-pro-max](../../ui-ux-pro-max/SKILL.md): run its `--design-system` search with non-sensitive product and audience terms from the brief, and focused `--domain style|color|typography` searches for gaps. Treat results as candidates, check each against the brief, the accessibility target and the stack. Propose two or three distinct visual directions (type pairing, colour approach, density, shape, motion), each in a short description and a small sample, with trade-offs against the brief and the search results each draws on. The owner chooses; record the choice and reasons. Do not persist the tool's generated design system: `tokens.css` and this README are the only source.
3. **Tokens (tokens.css).** Semantic names, not raw values: `--color-surface`, `--color-text-muted`, `--color-danger`, `--space-2`, `--radius-md`, `--font-body`, `--duration-fast`. Light and dark themes if in scope. Check the text and UI contrast of every foreground/background token pair against the accessibility target and record the ratios in README §2.
4. **Layout and responsive rules (README §3).** Page structure, navigation pattern, grid and spacing, breakpoints and what changes at each, behavior at 320 px width and 200 % zoom.
5. **Components and states (README §4).** The shared component roles (button, field, form, table or list, dialog, toast, navigation, empty state…), each with its states: default, hover, focus, active, disabled, loading, error, and the shared feedback patterns from the [state matrix](../../frontend-ui-design/references/state-matrix.md).
6. **Interaction, accessibility, language (README §5–§6).** Focus and keyboard rules, announcements, accessibility level, supported languages and directionality, date, number and plural formatting.
7. **Prototype.** Build `prototype/` in plain HTML, CSS and JavaScript using **only** `tokens.css` values. Show a few representative screens that exercise navigation, a form with validation, a list with empty and loading states, an error, a success and a dialog. Add a scenario switcher, a theme toggle and a language toggle where in scope. Synthetic data only. No product behavior is invented: screens illustrate the shared rules, not feature requirements.
8. **Check in a real browser.** Open every scenario at each supported viewport (at least 320, 768 and 1280 px wide unless the matrix says otherwise), with keyboard only, in each theme. Use Playwright or another browser tool when available and capture screenshots; otherwise describe exactly what was checked by hand. Run an automated accessibility scan when available. Fix differences between the prototype and the README. Record what was checked, how and the results in the gate (not in the README).

## 5. Self-check

- [ ] The brief and the chosen direction are confirmed by the owner; the research searches used are listed in the gate.
- [ ] The `ui-ux-pro-max` pre-delivery checklist (`references/pro-rules.md`) was walked over the prototype; each item passed, failed or not applicable.
- [ ] Every colour, space, radius, font and duration in the prototype comes from `tokens.css`.
- [ ] Every text/background token pair meets the contrast target; ratios are recorded.
- [ ] Every shared component lists its states; feedback patterns cover the state matrix.
- [ ] Every prototype scenario was viewed at each supported viewport and with keyboard only.
- [ ] Automated and manual accessibility results are reported separately.
- [ ] No feature-specific requirement appears.
- [ ] `check-foundation.mjs` passes, or its absence is reported.

## 6. Gate

Present the README, how to open the prototype, the scenarios and the browser evidence (screenshots or the exact checks). The owner reviews the rendered prototype, not only the text. On approval, set `Status: Approved YYYY-MM-DD (<owner>)` in the README.

**Next:** `conventions`.
