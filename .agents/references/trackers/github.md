# GitHub Issues Tracker

Use when *Project settings* say `Tracker: github`. Each ticket is mirrored by one GitHub issue, and each of its tasks by a sub-issue of that issue, so the team sees the work on GitHub. `tickets.md` in Git **stays the source of truth**: the validators and CI read it, and the issue follows it, never the other way round. Features stay in Git (no feature issues).

## Setup (once, with the owner's approval)

- `gh auth status` succeeds for the repository; the session can create issues and labels (`gh repo view --json viewerPermission`).
- Create the labels once: `status:ready`, `status:blocked`, `status:in-progress`, `status:in-review`, `status:done`, `status:cancelled`, `status:todo` (tasks; a task also uses `status:in-review`, `status:done` and `status:cancelled`), and `feature:FEAT-NNN` per feature as it is planned (`gh label create <name> --repo <owner/name> --color <hex>`). Changing existing labels needs the owner's approval.

## Publish tickets

At `/sdlc:plan <FEAT> tickets`, after the owner approved the breakdown (or an added ticket):

1. Check first: `gh issue list --repo <owner/name> --search "<TICKET-ID>: in:title" --state all` finds no existing issue for the ticket. Never create a second issue for one ticket.
2. Create it: `gh issue create --repo <owner/name> --title "<TICKET-ID>: <title>" --label "status:<state>" --label "feature:<FEAT-NNN>" --body <body>`. The body states the result, the ACs, the dependencies (ticket IDs, and `#N` once known) and the completion criteria, and links `tickets.md`; it does not restate the spec.
3. Record the mapping in the ticket's details in `tickets.md`: `- **Issue:** #N`, on the feature's docs branch, in the same PR as the breakdown. That line is bookkeeping the breakdown's approval covers.
4. Read back each issue (`gh issue view N --json number,title,labels`). If a create may have half-succeeded, search by title before retrying.

## Keep the issue in step

| Ticket State | Issue | Who updates it |
|---|---|---|
| `READY`, `BLOCKED` | open, `status:ready` / `status:blocked` | `plan tickets`; a dependency's merge turns `BLOCKED` into `READY` (relabel when its PR merges) |
| `IN-PROGRESS` | open, `status:in-progress` | `build prepare`, with the State commit |
| `IN-REVIEW` | open, `status:in-review` | `review assess`, with the review record; also when a repair reopens a ticket |
| `DONE` | closed as **completed**, `status:done` | after the ticket's PR merged and the required post-merge checks passed (`ship merge`, or whoever merged) |
| `CANCELLED` | closed as **not planned**, `status:cancelled` | when the owner's `CANCEL` is merged |

- Exactly one `status:` label at a time: `gh issue edit N --add-label status:<new> --remove-label status:<old>`. Close with `gh issue close N --reason completed` or `--reason "not planned"`; reopen a repaired ticket with `gh issue reopen N`.
- PR bodies reference the issue without closing it (`Refs #N`): the issue closes only after delivery is verified, not when the PR merges.
- Change the issue only for a State the repository already records. A label never moves first.
- Read back every write (label and closure reason). If only part of a write landed, report it and fix that part before anything else.

## Tasks as sub-issues

A ticket's tasks (`FEAT-NNN-TNN-KNN`, written by `build prepare`) are **sub-issues** of the ticket's issue. `tickets.md` stays the source of truth: the `#### Tasks` table gains an *Issue* column with `#N`.

1. At `build prepare`, after the owner confirmed the tasks: for each task search first (`gh issue list --search "<TASK-ID>: in:title" --state all`), then `gh issue create --title "<TASK-ID>: <what it does>" --label status:todo --label feature:<FEAT-NNN> --body <covers, test, link to the ticket issue>`.
2. Attach it to the ticket's issue: `gh api -X POST repos/<owner/name>/issues/<ticket issue>/sub_issues -F sub_issue_id=<id>`, where `<id>` is the task issue's numeric id (`gh api repos/<owner/name>/issues/<N> --jq .id`), not its number.
3. Write `#N` into the task's *Issue* cell in the same commit that adds the Tasks table and sets the ticket `IN-PROGRESS`. Read back: `gh api repos/<owner/name>/issues/<ticket issue>/sub_issues --jq '.[].number'`.

| Task State | Sub-issue | When |
|---|---|---|
| `TODO` | open, `status:todo` | created at `build prepare`; a fix task added after *changes required* the same way |
| `IN-REVIEW` | open, `status:in-review` | with the commit that finishes the task (built, its test green) |
| `DONE` | closed as **completed**, `status:done` | with the ticket's *ready for PR* review record commit (the ticket itself still waits for the merge) |
| `CANCELLED` | closed as **not planned**, `status:cancelled` | with the commit that cancels it |

## Check consistency

`node <sdlc-kit>/plugins/sdlc/scripts/check-tracker.mjs [--repo <owner/name>] .` compares every ticket with its issue: title prefix, one matching `status:` label, `feature:` label, open/closed and the closure reason; an approved ticket without `Issue:` is an error. It compares every task with its sub-issue the same way (read with `gh api …/issues/<N>/sub_issues`): the task's *Issue* must be a sub-issue of the ticket's issue, a `DONE` task's sub-issue must be closed, and a sub-issue titled `<TICKET-ID>-K…` that no task names is an error. A ticket `DONE` on the default branch whose issue is still open is a warning (the post-merge checks may still be running). Exit 3 means `gh` could not read issues: the check is blocked, not passed. Run it at `plan tickets`, `ship merge` and `ship accept`; a project can add it to CI with `permissions: issues: read` and `GH_TOKEN: ${{ github.token }}`.
