# Local Tracker

Use when *Project settings* say `Tracker: local`. `tickets.md` in Git is the whole tracker: there is nothing else to keep in step. Pull requests and required checks still live on GitHub.

## Where things are

| Information | Location |
|---|---|
| Ticket definitions, dependencies, ACs, exceptions | `tickets.md` in the feature folder, on the default branch once its docs PR merged |
| A ticket's current State while it is being built | `tickets.md` on the ticket's branch (`IN-PROGRESS`, `IN-REVIEW`, then `DONE` in its PR) |
| What is delivered | `tickets.md` on the refreshed default branch: `DONE` there means the ticket's PR merged |
| Review and acceptance evidence | the feature's `reviews/` and `acceptance.md` |
| Each feature's stage and every ticket's State, checked against evidence | `node <sdlc-kit>/plugins/sdlc/scripts/check-status.mjs .` |

## Working rules

- One editor per ticket, one ticket per branch and worktree. Ticket allocation and additions go through the feature's docs branch (`/sdlc:plan <FEAT> tickets`), one at a time, so two people never take the same number.
- Read States from the refreshed default branch when deciding what may start (`check-baseline.mjs --item <ID>`); a State on someone else's branch is not merged evidence.
- If two branches changed the same `tickets.md`, the later one rebases or merges the default branch, keeps both valid changes and every stable ID, and gets a delta review when its reviewed SHA moved.
- No issue is created and no tracker is mirrored. If the owner later switches to GitHub, publish the existing tickets as described in [GitHub tracker](github.md#publish-tickets).
