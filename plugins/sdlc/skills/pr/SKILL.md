---
name: pr
description: Prepare or update a scoped pull request in any Git repository when the user authorizes the change.
argument-hint: "[reviewable-scope]"
disable-model-invocation: true
---

# PR

**Invocation scope:** $ARGUMENTS. If absent, use only the explicitly requested task; ask when a material boundary is unclear.

1. Confirm the current repository, intended target branch, existing work and requested scope. Follow the user's direction and this project's branch/protection rules; never assume `main`, `dev` or a naming convention globally.
2. Preserve unrelated edits and present the change in a narrow reviewable branch.
3. Open or update the PR without merging, rewriting history or modifying protected branches. In an sdlc project follow [Git Publication](../../references/git-publication.md): commit subjects end with `[<ITEM-ID>]` on an item branch, the PR title is `<ITEM-ID>: <title>`, and what is pushed matches the approved candidate.
4. Use the project's PR template when there is one. Describe observable change, the approved scope or lane, deviations from it, dependencies, validation that actually ran (with its commit SHA), missing checks and material risk.
5. List review findings by class and the reviewed SHA. Commits made after it need a delta review, or an explicit owner waiver stating the unreviewed range and residual risk.
6. Leave follow-up decisions and deferred findings in the PR; open issues for them only when the owner authorizes it. Do not record progress or PR history in project documents; the only exception is the evidence records the workflow writes (review records and `acceptance.md`), which the PR links. Never call failing CI green, or flaky without a tracking issue; merging needs the owner's authorization for the exact PR and head.

Documentation, code, schema, data migrations and deploys have distinct risk profiles. A PR does not by itself authorize a database operation or production deployment.

**Handoff:** When a useful next step exists, suggest at most one matching skill with its concrete scope; in a host supporting namespaced plugin slash commands, show the exact command. Never auto-run the next skill or infer permission to merge, deploy or change persistent data.
