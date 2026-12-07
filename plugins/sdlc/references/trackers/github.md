# GitHub Issues Tracker

Use when *Project settings* say `Tracker: github`. Each ticket is mirrored by one GitHub issue so the team sees the work on GitHub. `tickets.md` in Git **stays the source of truth**: the validators and CI read it, and the issue follows it, never the other way round. Features stay in Git (no feature issues).

## Setup (once, with the owner's approval)

- `gh auth status` succeeds for the repository; the session can create issues and labels (`gh repo view --json viewerPermission`).
- Create the labels once: `status:ready`, `status:blocked`, `status:in-progress`, `status:in-review`, `status:done`, `status:cancelled`, and `feature:FEAT-NNN` per feature as it is planned (`gh label create <name> --repo <owner/name> --color <hex>`). Changing existing labels needs the owner's approval.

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

## Tasks

Tasks (`FEAT-NNN-TNN-KNN`) live only in `tickets.md`. They are not mirrored as issues or sub-issues; the ticket's issue may link the `tickets.md` section.

## Check consistency

`node <sdlc-kit>/plugins/sdlc/scripts/check-tracker.mjs [--repo <owner/name>] .` compares every ticket with its issue: title prefix, one matching `status:` label, `feature:` label, open/closed and the closure reason; an approved ticket without `Issue:` is an error. A ticket `DONE` on the default branch whose issue is still open is a warning (the post-merge checks may still be running). Exit 3 means `gh` could not read issues: the check is blocked, not passed. Run it at `plan tickets`, `ship merge` and `ship accept`; a project can add it to CI with `permissions: issues: read` and `GH_TOKEN: ${{ github.token }}`.
