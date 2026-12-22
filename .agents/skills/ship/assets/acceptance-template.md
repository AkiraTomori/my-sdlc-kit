<!--
Template for docs/features/FEAT-NNN-<slug>/acceptance.md. Written by /sdlc:ship <FEAT> accept on the branch
docs/accept-FEAT-NNN from the integrated main branch; Status becomes Approved only after the owner accepts.
The feature is accepted when this file, Approved, is merged. Never edited afterwards: a later change to the
feature is a new feature or an amendment with its own acceptance.
The validator (check-evidence.mjs) parses the header lines, the matrix table and the Gaps section.
Remove these comments.
-->
# Acceptance: FEAT-NNN <Feature name>

> **Status:** Draft
> **Verified at:** <full 40-character SHA of main where the checks below ran>
<!-- Only when the owner said "OVERRIDE FEAT-NNN accept-incomplete: <reason>":
> **Override:** <UTC time>Z accept-incomplete (<owner>): <reason>; gaps: <AC and ticket IDs accepted as unfinished> -->

## 1. Acceptance matrix

<!-- Every active AC in spec.md, once. Merged in: the PR (#NN) or merge commit. Result: passed | failed | not run.
Approved requires every row "passed". Mock-backed tests do not prove real integration. -->

| AC | Merged in | Code | Test | Result |
|---|---|---|---|---|
| AC-NNN | #NN | `path:line` | `file` "test name" | passed |

## 2. Integration and acceptance checks

<!-- The feature-level checks from test-strategy.md and design.md that ran on the SHA above, against the real
entry point. ACs: the ACs each check proves. Every AC tagged @acceptance in spec.md appears here; Approved requires
its check "passed". -->

| Check | ACs | Command | Result |
|---|---|---|---|
| CHK-NNN | AC-NNN | `<command>` | passed |

## 3. Gaps

<!-- Every gap is a new ticket or slice (back to /sdlc:plan). Approved requires "None." -->

None.

## 4. Browser checks

<!-- From /sdlc:browser-check on the SHA above. Every active AC tagged @ui has a row; Approved requires them passed.
"None." when the feature has no @ui AC. -->

| Screen and state | AC | Viewport | Method | Result | Evidence |
|---|---|---|---|---|---|
| <screen: state> | AC-NNN | <390x844, 1280x800> | <Playwright + axe> | passed | <test, run or artifact link> |
