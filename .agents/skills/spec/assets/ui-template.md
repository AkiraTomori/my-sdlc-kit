<!--
Template for docs/features/FEAT-NNN-<slug>/ui.md. Written by /sdlc:spec <FEAT> ui.
Feature-specific UI only; global tokens and shared components are linked, never redefined here.
Keep section numbers; write "None" where a section does not apply.
-->
# FEAT-NNN: <Feature name>: UI

> **Status:** Draft
> **Owner:** <person or role>
> **Global UI rules:** <link to the project's global UI document>
> **Prototype:** [ui-prototype/README.md](ui-prototype/README.md)

## 1. Summary

<One paragraph: what the actor does across these screens.>

## 2. Screens and flow

| Screen | Entry point / route | Actor | New or changed |
|---|---|---|---|
| <Forgot password> | </forgot-password> | <visitor> | new |

```mermaid
flowchart LR
  A[Sign in] -->|"Forgot password"| B[Forgot password]
  B -->|submitted| C[Check your email]
  B -->|cancel| A
```

## 3. State matrix

### <Screen name>

| State | What the actor sees | What they can do | Focus |
|---|---|---|---|
| initial | <…> | <…> | <first field> |
| submitting | <…> | <nothing; button disabled> | <unchanged> |
| validation error | <inline message per field> | <fix and resubmit> | <first invalid field> |
| <error type from api.md> | <…> | <…> | <message> |
| success | <…> | <…> | <heading> |
| empty / partial / offline / conflict / denied | <or "n/a: reason"> | | |

## 4. Coverage

| AC | Screen(s) | State(s) | Copy key |
|---|---|---|---|
| AC-001 | Forgot password → Check your email | success | <reset.sent> |

## 5. Interaction rules

- **Validation timing:** <…>
- **After an error:** <what input is kept>
- **Double submit:** <…>
- **Unsaved changes:** <…>

## 6. Copy

| Key | Text (<source language>) | Notes (plural, long text, locales) |
|---|---|---|
| <reset.sent> | <Check your email for a reset link.> | <…> |

## 7. Accessibility and responsive behavior

- **Landmarks and headings:** <…>
- **Labels and errors:** <…>
- **Focus order and return:** <…>
- **Announcements:** <polite live region on async results>
- **Viewports:** <behavior at each supported breakpoint>

## 8. Open decisions

None.

## Checklist

- [ ] Every `@ui` AC is in §4 with a screen and a state.
- [ ] Every error type from `api.md` §4 that can reach a screen has a state and copy.
- [ ] Every state names its focus target.
- [ ] No new token or shared component defined here.
- [ ] The prototype shows every state; its README records each viewport viewed in a browser.
