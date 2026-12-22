---
name: browser-check
description: Produce rendered evidence for a user interface change by running the real application in a browser (or simulator), driving each changed screen state at the supported viewports, checking keyboard use and accessibility, and measuring performance when a requirement asks; use when UI changed or @ui acceptance criteria need proof.
argument-hint: "[screens, ACs or ticket]"
---

# Browser Check

**Invocation scope:** $ARGUMENTS. If absent, use only the explicitly requested task; ask when a material boundary is unclear.

Reading a component shows what it should render. This skill records **what it did render**: the evidence behind the *ui* axis of a review and behind the *Browser checks* of an acceptance record. It changes no product code.

## 1. Plan the rows

From `ui.md` (state matrix, copy, §7), `docs/ui/README.md` (viewports, browsers) and the diff, list the screen states to see: every state behind an `@ui` AC in scope, plus the loading, empty, error and refused states the change can reach. Viewports are the project's supported ones; without a stated list, one narrow (390 px) and one wide (1280 px).

## 2. Run

1. Start the application with the *run* command of `docs/environment.md`, on the recorded SHA with a clean tree, with seeded, disposable data. Record the SHA. A prototype, a component sandbox or a mocked API is not the application: if a state can only be reached with a substitute, name the substitute in *Method*.
2. **Choose the method**, first that applies:
   - the project's own end-to-end tests: add the missing state there when the test budget (`design.md` §10) allows, so that the evidence repeats in CI;
   - a browser tool the session has (Playwright CLI or MCP server, a built-in browser);
   - for a native app, the simulator or device the project supports;
   - none available: ask the owner to look, and record it under *Manual checks* with their name. Never write a row for something nobody saw.
   Installing a browser or a package needs the owner's approval.
3. For each row reach the state **as a user does**, then check:
   - the content and copy keys of `ui.md`; nothing clipped, overlapping or scrolling sideways;
   - the flow with the keyboard alone, focus where the state matrix says, focus visible;
   - an automated accessibility scan (axe or the project's tool): no new violation. Report it as automated; it finds only part of the problems, so also go through the [accessibility checklist](../frontend-ui-design/references/accessibility.md);
   - no new console error and no failed request.
4. **Performance**, only when a `QR-`, `NFR-` or `CHK-` in scope sets a budget: measure that metric with the named tool, conditions and number of runs, and give the measured value beside the budget. A single local run is an indication, not proof. Without a budget, report nothing.

## 3. Evidence

Return rows in the form the [review record](../review/assets/review-record-template.md) uses:

| Screen and state | AC | Viewport | Method | Result | Evidence |
|---|---|---|---|---|---|
| Set new password: link used | AC-002 | 390x844, 1280x800 | Playwright + axe | passed | `e2e/reset.spec.ts` "used link" |

- **Result:** `passed`, `failed` or `not run`. A row that fails at one viewport is `failed`; say which one.
- **Evidence:** the test name, a CI run or artifact link, or a screenshot in `.sdlc/evidence/<ID>/` (private and not committed; attach it to the PR when it matters). Look at the screenshot before you cite it, and keep personal data out of it.
- A failure is reported with the steps to reproduce it. Fixing it belongs to `/sdlc:build <ID> run`.

Stop what you started (the server, the browser), by process ID.

**Handoff:** When a useful next step exists, suggest at most one matching skill with its concrete scope; in a host supporting namespaced plugin slash commands, show the exact command. Never auto-run the next skill or infer permission to merge, deploy or change persistent data.
