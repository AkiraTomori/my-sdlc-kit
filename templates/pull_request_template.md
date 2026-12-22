<!-- Process: AGENTS.md §5.2 (stage 9). Write "None" in a section that does not apply; do not delete it. Write only what has evidence. -->

## Lane
<!-- Lane B (an item branch): write "**Lane:** B — <ITEM-ID>" and delete the list. Lane A: every trigger must be "no";
one "yes" makes the change lane B. `/sdlc:ship pr` checks these lines on lane A branches: a "yes" fails, a missing line warns. -->
**Lane:** <A — why it is lane A | B — ITEM-ID>

- API or contract change: <no | yes>
- Database, migration or persisted data shape: <no | yes>
- Security, authentication or authorization: <no | yes>
- Ownership or persistence semantics: <no | yes>
- Concurrency, locking or versioning: <no | yes>
- Architecture (new module, dependency or infrastructure): <no | yes>
- New or changed product behavior: <no | yes>

## 1. Summary
<!-- What the user sees differently. -->

## 2. Approved scope
<!-- Design document, date of owner approval, related D decisions. Lane A: why it is lane A. -->

## 3. Changes
<!-- Data/migration, contracts, API, UI, gate tests, documents. -->

## 4. Deviations from the approved documents
<!-- Where the implementation differs or the documents are silent, and who chose. -->

## 5. Out of scope but included in this PR
<!-- Each item: why, and the date the owner asked for it. -->

## 6. What ran
<!-- Command, HEAD, clean tree or not, result, duration, test counts. Keep local and remote CI separate; if CI has no result yet, say so. -->

## 7. Review findings
<!-- Link the review record(s) (`reviews/<ITEM>-<sha7>.md`) and give the reviewed SHA and verdict. Blocker / Should fix / Deferred, one line each with how it was handled.
Lane A that changes code: the findings themselves, and these two lines (`/sdlc:ship pr` binds them to the head):
**Reviewed:** <full 40-character SHA>
**Verdict:** ready for PR
and, when the change touches a security-relevant file (dependencies, workflows, Dockerfiles, middleware…):
**Security:** checked — <what was checked> -->

## 8. Commits after review
<!-- `<reviewed sha>..HEAD`: only evidence records; or the delta review record; or the owner's waiver record (risk). `/sdlc:ship pr` checks this binding. -->

## 9. Deferred findings
<!-- Each item: why it is deferred; issue number when the owner allows opening one. Not written into documents. -->

## 10. Risks and limits
<!-- Include merge/deploy notes (migration, reindex). A non-required red check only with the owner's "WAIVE <check> on #<PR>": check, run link, reason, tracking issue, residual risk, owner, date. A required check cannot be waived. -->

## 11. Process metrics
<!-- Design review rounds; proposed / approved dates; lines +/-, file count; findings per class; whether post-review commits were reviewed. -->
