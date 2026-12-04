<!--
Template for docs/ui/README.md. Written by /sdlc:architect ui. Global rules only; features link here.
The validator checks the Status line, that the Tokens link exists and that prototype/index.html exists. Remove these comments.
-->
# UI Foundations: <Product name>

> **Status:** Draft
> **Owner:** <person or role>
> **Tokens:** [tokens.css](tokens.css)
> **Prototype:** [prototype/index.html](prototype/index.html)

## 1. Brief and direction

- **Users and context:** <devices, environment, frequency of use>
- **Tone:** <…>
- **Directions considered:** <A: …; B: …>
- **Chosen:** <direction and reasons, confirmed by the owner on YYYY-MM-DD>

## 2. Tokens

| Role | Token | Light | Dark | Contrast vs surface |
|---|---|---|---|---|
| Body text | `--color-text` | <#1a1a1a> | <#f2f2f2> | <15.3:1> |

Typography scale, spacing scale, radii, elevation and motion durations: see `tokens.css`; reduced motion: <rule>.

## 3. Layout and responsive behavior

- **Structure and navigation:** <…>
- **Breakpoints:** <320 / 768 / 1280: what changes>
- **Zoom and reflow:** <behavior at 200 % and 320 px>
- **Browser matrix:** <from tech-stack.md>

## 4. Components and states

| Component | Role | States |
|---|---|---|
| Button | <primary, secondary, danger> | default, hover, focus, active, disabled, loading |
| Field | <…> | default, focus, invalid with message, disabled |

**Shared feedback:** loading, empty, error, success, conflict and offline patterns, following the state matrix.

## 5. Interaction and accessibility

- **Target:** WCAG 2.2 AA <or as set>
- **Focus and keyboard:** <…>
- **Announcements:** <…>

## 6. Language and formatting

- **Languages:** <…>; **direction:** <ltr>
- **Dates, numbers, plurals:** <…>

## 7. Prototype

- **Open:** <how to open prototype/index.html>
- **Scenarios:** <list, with the rules each shows>
- **Toggles:** <theme, language>
