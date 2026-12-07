# Work Items and Evidence

What a work item's state means, what evidence a gate leaves behind, and how exceptions are recorded. IDs and their formats are in [IDs and Traceability](ids-and-traceability.md); where each file lives is in [Artifact Layout](artifact-layout.md).

## 1. Work-item state

A ticket's State lives in the State column of `tickets.md`; it is a claim that `check-status.mjs` checks against evidence on disk, and CI runs it on every PR.

| State | Set by | Requires |
|---|---|---|
| `READY` / `BLOCKED` | `plan tickets` at approval | `READY` only when every dependency is `DONE` |
| `IN-PROGRESS` | `build prepare`, on the ticket's branch | design APPROVED, breakdown Approved, `docs/environment.md` Approved, every dependency `DONE` |
| `IN-REVIEW` | `review assess`, with the review record | — (stays during fixes) |
| `DONE` | `ship pr`, in the ticket's PR | a *ready for PR* review record of the ticket; true on the default branch only once merged |
| `CANCELLED` | the owner | a `Cancelled: <date> (<owner>): <reason>` line; a cancelled dependency stays unsatisfied |

Tickets added after the breakdown was approved (new work, or a repair) carry `- **Added:** <date> (<owner>): <reason>` in their details: that line is their approval, and the file's `Status:` stays Approved so work in flight is not invalidated. A repair ticket also carries `- **Repairs:** <ITEM-ID or FEAT-NNN>`; it owns no AC, and while it is open the repaired ticket is `IN-REVIEW`, not `DONE` ([Git Publication §7](git-publication.md#7-verify-delivery-repair-a-failed-post-merge-check)). Work that started while a dependency was `DONE` stays valid when that dependency is reopened for a repair; unstarted dependents wait.

A feature without tickets is one slice; its stage is derived from its evidence (design, review record, `acceptance.md`). A feature is accepted when an Approved `acceptance.md` is on the default branch, which requires every ticket `DONE` or `CANCELLED`. Read states from the default branch when deciding what may start.

## 2. Evidence records

An evidence record holds the confirmed outcome of a gate, not progress notes. Each is bound to a full commit SHA, written only after the owner confirms at a gate, and never edited afterwards: a later review is a new file. `check-evidence.mjs` validates them.

| Record | Written by | Holds |
|---|---|---|
| `reviews/<ITEM>-<sha7>.md` ([template](../skills/review/assets/review-record-template.md)) | `/sdlc:review <ITEM> assess`, after the owner confirms the verdict | reviewed and base SHAs, verdict, requirement matrix, findings, deferrals, what was not verified; or a waiver of commits after the last review |
| `acceptance.md` ([template](../skills/ship/assets/acceptance-template.md)) | `/sdlc:ship <FEAT> accept`, from the integrated default branch | every active AC → merged change → code → passing test, at a recorded SHA; integration checks; gaps |
| `docs/environment.md` §6 ([template](../skills/scaffold/assets/environment-template.md)) | `/sdlc:scaffold ci` | the run that failed on a deliberate assertion and the run that passed after restoring it |

On a pull request, the latest review record of the branch's item must be bound to the head: its reviewed SHA is an ancestor of the head, and later commits only add evidence records or change ticket States ([Git Publication](git-publication.md)).
