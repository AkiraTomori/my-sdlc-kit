<!--
Template for docs/features/FEAT-NNN-<slug>/reviews/<ITEM>-<first 7 characters of the reviewed SHA>.md.
Written by /sdlc:review <ITEM> assess AFTER the owner confirms the verdict at the gate, then committed on the
item's branch. Never edited afterwards: a later review (delta, re-review, waiver) is a new file.
The validator (check-evidence.mjs) parses the header lines, the matrix table and the Findings section.
Remove these comments.
-->
# Review: <ITEM> at <sha7>

> **Item:** <FEAT-NNN or FEAT-NNN-TNN>
> **Kind:** <full | delta | waiver>
> **Format:** 2
> **Reviewed:** <full 40-character SHA of the reviewed head>
> **Base:** <full SHA: merge base for a full review; the previously reviewed SHA for a delta or a waiver>
> **Verdict:** <ready for PR | changes required>
> **Confirmed:** <YYYY-MM-DD> (<owner who confirmed the verdict>)
> **Sources:** spec.md (<status>), api.md (<status>), data-impact.md (<status>), ui.md (<status>), design.md (<APPROVED date>)

<!-- A waiver (the owner accepts commits after the last review without a delta review) has no sections below.
Add instead:  > **Risk:** <unreviewed range <base>..<reviewed>, residual risk, tracking issue> -->

## 1. Requirement matrix

<!-- Every AC, FR and BR in scope. A full review of a feature lists every active AC. A delta review lists the rows it changed.
A full review of a ticket lists every AC of the ticket.
Status: Implemented | Partial | Missing | Incorrect | Not verifiable. "ready for PR" allows no Missing or Incorrect row.
Implemented names code and a test. Partial, Missing and Incorrect rows are cited by a finding; Not verifiable rows in §4. -->

| ID | Status | Code | Test (level) |
|---|---|---|---|
| AC-NNN | Implemented | `path:line` | `file` "test name" (API) |

## 2. Findings

<!-- In the code-review findings format (B1… Blocker, S1… Should fix, D1… Deferred). "ready for PR" allows no Blocker, and a Should
fix only when §3 names it. Each finding has Source, Evidence and Verified lines. Write "None." when there is none. -->

None.

## 3. Deferred and accepted risks

<!-- Should-fix findings the owner deferred, and risks the owner accepted, each with the owner's reason. -->

None.

## 4. Not verified

<!-- What could not be verified and what would verify it. -->

None.

## 5. Manual checks

<!-- Every manual row of design §10 in scope. A person runs the procedure and confirms: Result passed, the verifier's name
and the date they confirmed. "ready for PR" needs every row confirmed; the agent never fills Verifier or Confirmed. -->

| Check | Procedure | Expected | Result | Verifier | Confirmed |
|---|---|---|---|---|---|
| None. | | | | | |

## 6. Review coverage

<!-- Every axis once. Result: checked | not applicable. Evidence: what was inspected, or why the axis does not apply.
spec, correctness, tests and maintainability always apply. The ship check requires security and ui to be "checked" when the reviewed
range touches their files (security paths, UI paths). -->

| Axis | Result | Evidence |
|---|---|---|
| spec | checked | <matrix and conformance tables: which documents> |
| correctness | checked | <files, branches and error paths read> |
| security | <checked or not applicable> | <boundaries traced; control numbers that held> |
| data | <checked or not applicable> | <invariants, concurrency, migration> |
| tests | checked | <how each test was shown to be able to fail> |
| maintainability | checked | <what was searched for reuse; CV- rules checked> |
| compatibility | <checked or not applicable> | <contracts and consumers> |
| performance | <checked or not applicable> | <QR-/QS- and measurement, or why none> |
| ui | <checked or not applicable> | <screens rendered, see §7> |

## 7. Browser evidence

<!-- From /sdlc:browser-check, at the reviewed SHA. Needed when the ui axis is checked; every @ui AC marked Implemented has a
row. Result: passed | failed | not run; "ready for PR" needs every row passed. "None." when there is no UI in scope. -->

| Screen and state | AC | Viewport | Method | Result | Evidence |
|---|---|---|---|---|---|
| None. | | | | | |

## 8. Previous findings

<!-- Delta review: every Blocker and Should fix of the previous record. Outcome: fixed | deferred (Should fix only, with the
owner's reason in §3) | still open (repeated in §2). "None." in a full review. -->

| Finding | Outcome | Evidence |
|---|---|---|
| None. | | |
