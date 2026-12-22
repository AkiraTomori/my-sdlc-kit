# Work Items and Evidence

What a work item's state means, what evidence a gate leaves behind, and how exceptions are recorded. IDs and their formats are in [IDs and Traceability](ids-and-traceability.md); where each file lives is in [Artifact Layout](artifact-layout.md).

## 1. Work-item state

The tracker is set in *Project settings*: [local](trackers/local.md) (`tickets.md` is the tracker) or [github](trackers/github.md) (each ticket mirrored by an issue). In both, `tickets.md` is the source of truth. A ticket's State lives in the State column of `tickets.md`; it is a claim that `check-status.mjs` checks against evidence on disk.

| State | Set by | Requires |
|---|---|---|
| `READY` / `BLOCKED` | `plan tickets` at approval | `READY` only when every dependency is `DONE` |
| `IN-PROGRESS` | `build prepare`, on the ticket's branch | design APPROVED, breakdown Approved, `docs/environment.md` merged, every dependency `DONE` |
| `IN-REVIEW` | `review assess`, with the review record | a `#### Tasks` table with no `TODO` task when the review starts (stays during fixes; a fix may be a new `TODO` task) |
| `DONE` | `ship pr`, in the ticket's PR | a *ready for PR* review record of the ticket and every task `DONE` or `CANCELLED`; true on the default branch only once merged |
| `CANCELLED` | the owner | a `Cancelled: <date> (<owner>): <reason>` line; a cancelled dependency stays unsatisfied |

Tickets added after the breakdown was approved (new work, or a repair) carry `- **Added:** <date> (<owner>): <reason>` in their details: that line is their approval, and the file's `Status:` stays Approved so work in flight is not invalidated. A repair ticket also carries `- **Repairs:** <ITEM-ID or FEAT-NNN>`; it owns no AC, and while it is open the repaired ticket is `IN-REVIEW`, not `DONE` ([Git Publication §7](git-publication.md#7-verify-delivery-repair-a-failed-post-merge-check)). Work that started while a dependency was `DONE` stays valid when that dependency is reopened for a repair; unstarted dependents wait.

**Tasks.** Each ticket's children are its tasks (`FEAT-NNN-TNN-KNN`), written by `build prepare` as a `#### Tasks` table in the ticket's details: the ACs each covers, the test it starts from, and a State: `TODO` (not built), `IN-REVIEW` (built and green, waiting for the ticket's review), `DONE` (set only by the ticket's *ready for PR* review record commit) or `CANCELLED`. Every AC of the ticket has a live task; a review starts only when no task is `TODO`; a fix after *changes required* may add a `TODO` task while the ticket stays `IN-REVIEW`; the ticket is `DONE` only when every task is `DONE` or `CANCELLED`. Task State changes after the review are state-only changes that review binding allows; a new task is not. Tasks share the ticket's branch, PR and review record; with the github tracker each is a sub-issue of the ticket's issue. They are build records: the baseline comparison ignores them, but review binding does not, so a task added after the review needs a delta review.

Every feature is built as tickets (one ticket for a small feature). A feature accepted before that rule may have no `tickets.md`; it keeps its feature-level review record. A feature is accepted when an Approved `acceptance.md` is on the default branch, which requires every ticket `DONE` or `CANCELLED`. Read states from the default branch when deciding what may start.

## 2. Evidence records

An evidence record holds the confirmed outcome of a gate, not progress notes. Each is bound to a full commit SHA, written only after the owner confirms at a gate, and never edited afterwards: a later review is a new file. `check-evidence.mjs` validates them.

| Record | Written by | Holds |
|---|---|---|
| `reviews/<ITEM>-<sha7>.md` ([template](../skills/review/assets/review-record-template.md)) | `/sdlc:review <ITEM> assess`, after the owner confirms the verdict | reviewed and base SHAs, verdict, requirement matrix, findings, deferrals, what was not verified, coverage of every review axis, browser evidence, the outcome of previous findings; or a waiver of commits after the last review |
| `acceptance.md` ([template](../skills/ship/assets/acceptance-template.md)) | `/sdlc:ship <FEAT> accept`, from the integrated default branch | every active AC → merged change → code → passing test, at a recorded SHA; integration checks; gaps; browser checks of every `@ui` AC |
| `docs/environment.md` §6 ([template](../skills/scaffold/assets/environment-template.md)) | `/sdlc:scaffold ci` | the run that failed on a deliberate assertion and the run that passed after restoring it |

Review records carry `Format: 2`. A record without it was written before the stricter rules: it stays valid as history and is never edited, but it cannot bind a pull request, so an item still open after an upgrade is reviewed again.

On a pull request, records form a chain from the latest back to a full review that starts at the merge base: each delta or waiver starts at the SHA the previous record reviewed, a delta answers every Blocker and Should fix before it, and a waiver cannot follow *changes required*. When a reviewed range touches a security path or a UI file, that axis must be *checked*. Paths come from `sdlc.config.json` at the merge base, so a PR cannot loosen its own rules.

On a pull request, the latest review record of the branch's item must be bound to the head: its reviewed SHA is an ancestor of the head, and later commits only add evidence records, change ticket States or (with a warning) change Markdown ([Git Publication](git-publication.md)).

## 3. Overrides, waivers and cancellation

Exceptions come only from the owner, in a fixed form, and are recorded on the item they change. The agent proposes; it never writes an exception the owner did not state.

| The owner says | Effect | Recorded as |
|---|---|---|
| `OVERRIDE <TICKET-ID> allow-work: <reason>` | The ticket may start although the dependencies it names are not `DONE` | in the ticket's details: `- **Override:** <UTC time>Z allow-work (<owner>): <reason>; conditions: <dependency IDs and what is unmet>; scope: <permitted work>` |
| `OVERRIDE <FEAT-NNN> accept-incomplete: <reason>` | Acceptance may name gaps: ACs not passed, tickets not done | in `acceptance.md`'s header: `> **Override:** <UTC time>Z accept-incomplete (<owner>): <reason>; gaps: <AC and ticket IDs>` |
| `WAIVE <ITEM-ID> review: <reason>` | Commits after the last review are accepted unreviewed | a review record with `Kind: waiver` and a `Risk:` line ([§2](#2-evidence-records)) |
| `WAIVE <check> on #<PR>: <reason>` | A **non-required** red check does not block the merge | the PR body's *Risks and limits*: check, run link, reason, tracking issue, residual risk, owner, date |
| `CANCEL <TICKET-ID>: <reason>` | The ticket is withdrawn | State `CANCELLED` and `- **Cancelled:** <date> (<owner>): <reason>[; replaced by <TICKET-ID>]`; the definition stays as it was |
| `DEFER <finding>: <reason>` | A Should-fix finding becomes Deferred | the review record's *Deferred and accepted risks* |

- An override names exactly what it permits. `allow-work` applies only to the dependencies listed in its conditions; `accept-incomplete` only to the IDs listed as gaps. The validators honor nothing broader, and reject an `Override:` line that does not match the form.
- An exception does not change anyone else's obligations: dependents of a cancelled ticket stay blocked (a cancelled dependency is never satisfied) until they are cancelled, replaced or get their own `allow-work`; each ticket still needs its own review record to be `DONE`.
- No exception makes a **required** check pass, removes the review record a merge needs, bypasses repository protections, or authorizes a merge or a release.
- An override recorded on a docs branch takes effect for entry checks only once it is merged ([Git Publication §1](git-publication.md#1-branches-and-the-merged-baseline)).

## 4. Verification methods

Every test row of `design.md` §10 names how it is verified, and the owner approves the methods with the design.

| Method | When | What proves it |
|---|---|---|
| `test-first` | the default | the test was seen failing on the intended assertion before the code made it pass |
| `test-after` | only with a reason approved in §10 (for example: the behavior needs a lock or harness the slice builds first) | the agreed tests exist and pass before the build gate |
| `manual` | only with a reason approved in §10, a named verifier and a procedure with its expected result | the verifier ran the procedure and confirmed it; recorded in the review record's *Manual checks* (result, verifier, date) |

- The build's test plan copies each method from §10; a different method is a difference shown at the `build prepare` gate, never a silent change.
- A manual item is never done on the agent's word. Until the verifier confirms, it is *awaiting <verifier>*, and a review record cannot say *ready for PR* while a manual check lacks a passed result, a verifier and a date.
- Automated checks still run for a manual item where they apply. A broken harness or missing service is not the intended failure of a `test-first` item.
