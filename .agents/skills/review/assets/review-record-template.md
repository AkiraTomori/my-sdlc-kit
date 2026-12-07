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
> **Reviewed:** <full 40-character SHA of the reviewed head>
> **Base:** <full SHA: merge base for a full review; the previously reviewed SHA for a delta or a waiver>
> **Verdict:** <ready for PR | changes required>
> **Confirmed:** <YYYY-MM-DD> (<owner who confirmed the verdict>)
> **Sources:** spec.md (<status>), api.md (<status>), data-impact.md (<status>), ui.md (<status>), design.md (<APPROVED date>)

<!-- A waiver (the owner accepts commits after the last review without a delta review) has no sections below.
Add instead:  > **Risk:** <unreviewed range <base>..<reviewed>, residual risk, tracking issue> -->

## 1. Requirement matrix

<!-- Every AC, FR and BR in scope. A full review of a feature lists every active AC. A delta review lists the rows it changed.
Status: Implemented | Partial | Missing | Incorrect | Not verifiable. "ready for PR" allows no Missing or Incorrect row. -->

| ID | Status | Code | Test (level) |
|---|---|---|---|
| AC-NNN | Implemented | `path:line` | `file` "test name" (API) |

## 2. Findings

<!-- In the code-review findings format (B1… Blocker, S1… Should fix, D1… Deferred). "ready for PR" allows no Blocker.
Write "None." when there is none. -->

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
