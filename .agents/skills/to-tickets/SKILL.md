---
name: to-tickets
description: Break a confirmed feature spec into small, demoable end-to-end tickets with clear blocking dependencies; use only when implementation planning is requested.
disable-model-invocation: true
argument-hint: "[approved-spec]"
---

# To Tickets

**Invocation scope:** $ARGUMENTS. If absent, use only the explicitly requested task; ask when a material boundary is unclear.

1. Read the confirmed feature outcome, scope and relevant design.
2. Split work into narrow vertical slices that each deliver a meaningful user behavior, rather than separate frontend/backend/test phases.
3. For each proposed ticket, give its ID (`FEAT-NNN-TNN`, numbered after the highest ever used in the feature), title, user-visible result, the ACs it delivers, prerequisites/blockers and completion criteria. Every AC in scope belongs to exactly one ticket. When written to the repository, the list lives in the feature folder as `tickets.md`, from the [template](assets/tickets-template.md): its State column starts at `READY` (no dependency, or every dependency `DONE`) or `BLOCKED`.
4. Ask the owner whether the granularity and dependencies are right. Adjust before publication.
5. Publish only to the tracker in *Project settings*, after the owner agrees to the breakdown: [local](../../references/trackers/local.md) (nothing beyond `tickets.md`) or [github](../../references/trackers/github.md) (one issue per ticket, its number recorded as `- **Issue:** #N`).

Use domain language; omit brittle implementation file paths. A feature inventory, draft spec or classification alone is not permission to create a backlog or implement it.

**Handoff:** When a useful next step exists, suggest at most one matching skill with its concrete scope; in a host supporting namespaced plugin slash commands, show the exact command. Never auto-run the next skill or infer permission to merge, deploy or change persistent data.
