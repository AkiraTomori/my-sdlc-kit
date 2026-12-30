# Step: ci

**Produces:** CI workflows running the verify gate, and every `CHK-` the strategy runs on PR; the required checks on the default branch; the **enforcement proof**; `docs/environment.md` §5–§6. Then the owner approves the whole environment and merges the scaffold PR.
**Owns:** workflow files, job and check names, triggers, permissions, caching, the list of required checks.
**Does not own:** what the checks are (test strategy), the commands (earlier steps), repository settings beyond required checks (the owner's).

## 1. Entry check

- [ ] The owner confirmed `/sdlc:scaffold tests`; `environment.md` §1–§4 are filled.
- [ ] The repository has a remote the owner named; pushing `chore/scaffold` is authorized for this step.

## 2. Read set

**Must read**
- `environment.md` §2 and §4; `test-strategy.md` §7–§8 (which checks run on PR, nightly, release).
- Existing workflows and the default branch's ruleset or branch protection.
- `<plugin>/templates/workflows/security.yml`.

## 3. Applicability

Always applies.

## 4. Procedure

1. **Workflows.** CI builds, tests and scans the software; the *SDLC Artifacts Gate* that setup installed only reports on documents, reviews and lanes, never fails and is not required. Copy the scans (`templates/workflows/security.yml`: *Secret scan*, *Dependency scan*) and set their default branch. A project that already runs equivalent scanners keeps them and names the jobs "secret scan" and "dependency scan" in §5. Before requiring them, run both on the whole repository: a real secret is revoked and rotated first, and each accepted finding is the owner's decision with a reason. Add the project workflow: the verify command and each `CHK-` with *Runs* = PR, on `pull_request`, `merge_group` and pushes to the default branch. Minimum permissions (`contents: read` unless a job needs more), actions pinned to commit SHAs, no secrets exposed to pull requests from forks, timeouts set. No workflow-level path filters on required checks: a required check that does not run proves nothing.
2. **Validate locally.** Check workflow syntax with the tools available (`actionlint` when installed) and run each job's command locally.
3. **Draft PR.** With the owner's approval, push `chore/scaffold` and open the scaffold PR as a **draft**. Report the first run's results; a check with no result yet is *pending*, never green.
4. **Enforcement proof.** Present two snapshots for approval: one with a deliberate failing assertion in a harness covered by a required job, and its restoration. After approval, push the failure and confirm the required check **fails on that assertion**; push the restoration and confirm it **passes**. Record both commits and run links in §6. A syntax error, a skipped job, a cancelled run or a missing service is not the proof.
5. **Required checks.** Ask the owner to require *Secret scan*, *Dependency scan* and the project's verify job in the default branch's ruleset (and the merge queue, if used), or do it when the owner authorizes that change. Read the setting back and record each job in §5 with `Required: yes` only once it is.
6. **Finish the record.** Fill §5 and §6, run `check-foundation.mjs`, and mark the PR ready for review.

## 5. Self-check

- [ ] Every `CHK-` with *Runs* = PR appears in a §4 harness or a §5 job.
- [ ] *Secret scan*, *Dependency scan* and the verify job are required on the default branch (read back, not assumed).
- [ ] §6 shows the deliberate failure failing and the restoration passing, on the same required check, with run links.
- [ ] The PR head is the restored snapshot, and its required checks passed on that head.
- [ ] `check-foundation.mjs` has run with `environment.md` set to Approved (before the final write); its warnings, a missing scan included, are fixed or listed at the gate.

## 6. Gate

Present `environment.md` in full, the PR with its final-head checks, the ruleset read-back and the proof. On the owner's approval, set `Status: Approved YYYY-MM-DD (<owner>)`, commit it on `chore/scaffold`, and confirm the checks pass on that head. The owner merges the PR; the merge is the approval that counts, and the scaffold is complete with it. If the status line was left at Draft, do not open a PR only to change it.

**Next:** `/sdlc:spec FEAT-NNN behavior` for the first feature in the catalog order.
