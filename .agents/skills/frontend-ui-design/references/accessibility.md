# Accessibility Checklist

Target WCAG 2.2 AA unless the project's `AGENTS.md` or spec sets another level. Apply per feature; global foundations (tokens, contrast of the palette, shared components) belong to the project's UI document.

## Structure

- [ ] One `h1` per page; headings in order without skipping levels.
- [ ] Landmarks: `header`, `nav`, `main`, `footer`; one `main`.
- [ ] Page `title` changes on navigation in single-page apps.

## Forms

- [ ] Every input has a visible label tied to it; placeholders are not labels.
- [ ] Required fields marked in text, not by colour alone.
- [ ] Errors are linked to their field (`aria-describedby`) and say how to fix them.
- [ ] Autocomplete attributes on personal fields (`email`, `current-password`, `new-password`, `name`).

## Keyboard and focus

- [ ] Everything operable by keyboard, in a logical order; no keyboard trap.
- [ ] Visible focus indicator on every interactive element.
- [ ] Dialogs move focus in, trap it while open, and return it to the trigger on close; `Esc` closes.
- [ ] After async success or error, focus moves to the result or the first error as the state matrix says.

## Feedback

- [ ] Async results announced through a polite live region (errors may be assertive).
- [ ] No information conveyed by colour alone.
- [ ] Time limits can be extended or are long enough, and the user is warned.

## Visual and responsive

- [ ] Text contrast at least 4.5:1 (3:1 for large text and UI component boundaries).
- [ ] Content reflows at 320 CSS px width without horizontal scrolling (except tables, maps, code).
- [ ] Text can be zoomed to 200% without loss of content.
- [ ] Touch targets at least 24×24 CSS px.
- [ ] Motion respects `prefers-reduced-motion`.

## Evidence

Automated tools (axe, Lighthouse) find a subset of issues. Report automated results and manual checks separately, and never claim full conformance from automation alone.
