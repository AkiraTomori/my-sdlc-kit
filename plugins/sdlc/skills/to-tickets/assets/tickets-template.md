<!--
Template for docs/features/FEAT-NNN-<slug>/tickets.md. Written by /sdlc:plan <FEAT> tickets; the Status line
records the owner's approval of the breakdown, which then freezes every column except State.
State is a claim the validator (check-status.mjs) checks against evidence:
  READY        not started, every dependency DONE            (set at approval)
  BLOCKED      not started, a dependency not DONE            (set at approval; READY once they are DONE)
  IN-PROGRESS  /sdlc:build <TICKET> prepare started it       (needs design APPROVED, tickets Approved, environment Approved, dependencies DONE)
  IN-REVIEW    /sdlc:review <TICKET> assess started; stays during fixes
  DONE         set by /sdlc:ship <TICKET> pr in the ticket's PR, so main shows DONE only once that PR is merged (needs a "ready for PR" review record)
  CANCELLED    the owner withdrew it (needs a "Cancelled:" line in its details); a CANCELLED dependency stays unsatisfied
State changes happen on the ticket's branch; main changes from READY to DONE when the ticket's PR merges.
Every active AC belongs to exactly one ticket that is not CANCELLED (repair tickets own none).
A ticket added after approval gets "- **Added:** YYYY-MM-DD (owner): reason"; a repair also gets
"- **Repairs:** FEAT-NNN-TNN — <check> failed at <sha7> (<run link>)" and sets the repaired ticket to IN-REVIEW.
Owner exceptions (Work Items and Evidence §3) go in the ticket's details:
"- **Override:** <UTC>Z allow-work (owner): reason; conditions: <dependency IDs>",
"- **Cancelled:** YYYY-MM-DD (owner): reason[; replaced by FEAT-NNN-TNN]".
Remove these comments.
-->
# FEAT-NNN: <Feature name> — Tickets

> **Status:** Draft

## 1. Tickets

| Ticket | Title | ACs | Depends on | State |
|---|---|---|---|---|
| FEAT-NNN-T01 | <user-visible result> | AC-001 | none | READY |
| FEAT-NNN-T02 | <user-visible result> | AC-002, AC-003 | FEAT-NNN-T01 | BLOCKED |

## 2. Ticket details

### FEAT-NNN-T01: <title>

- **Result:** <what a user or system can do when it is merged>
- **Design:** <design.md §11 steps it covers>
- **Completion:** <the tests and checks that prove it, from design §10>

<!-- Written by /sdlc:build FEAT-NNN-T01 prepare, not at planning. Every AC of the ticket in a live task;
State TODO | IN-REVIEW (built, waiting for the ticket review) | DONE (set by the ticket's ready-for-PR review) | CANCELLED.
The ticket's review starts when no task is TODO; the ticket is DONE only when every task is DONE or CANCELLED.
With the github tracker add a last column "Issue" holding each task's sub-issue as #N.
#### Tasks

| Task | Covers | Test first | State |
|---|---|---|---|
| FEAT-NNN-T01-K01 | AC-001; design §11 step 1 | `<file>` "<test name>" | TODO |

Also written by prepare and kept true during run: what design §14 left open or what changed since. Decision is
reuse | extend | new; or one line "None: covered by design §14" instead of the table.
#### Reuse

| Need | Decision | Existing code | Why |
|---|---|---|---|
| <capability> | <reuse / extend / new> | `<path>` `<symbol>` | <how it fits, or what was searched and why it does not> |
-->

### FEAT-NNN-T02: <title>

- **Result:** <…>
- **Design:** <…>
- **Completion:** <…>
