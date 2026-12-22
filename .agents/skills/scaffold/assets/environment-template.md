<!--
Template for docs/environment.md. Written by /sdlc:scaffold (runtime → tests → ci) on the branch chore/scaffold.
Each step fills its sections and they are approved together at the ci step; Status stays Draft until then.
The validator (check-foundation.mjs) parses the Status line and the tables in §2, §4, §5 and §6.
Replace every <...>. Keep the section numbers. Remove these comments.
-->
# <Project name> — Environment

> **Status:** Draft
> **Owner:** <person or role who approves the scaffold>
> **Base:** <SHA the scaffold branch started from>

## 1. Layout

<!-- runtime step. One row per unit (application, service, library) from the system design's building blocks. -->

| Unit | Folder | Building block | Scoped AGENTS.md |
|---|---|---|---|
| <api> | `<apps/api>` | <system-design §N block> | <yes: apps/api/AGENTS.md / no> |

## 2. Commands

<!-- runtime and tests steps. Every command was run on a clean checkout at the SHA given. Result: passed | failed.
The "verify" row is the final gate that every workflow step calls "the verify command". -->

| Purpose | Command | Verified at | Result |
|---|---|---|---|
| setup | `<command>` | <sha7> | passed |
| run | `<command>` | <sha7> | passed |
| inner loop | `<command for one file>` | <sha7> | passed |
| verify | `<verify command>` | <sha7> | passed |

## 3. Services

<!-- runtime step. Development and test services (database, queue, mail catcher…). "None" when there is none. -->

| Service | Purpose | How it starts | Isolation for tests |
|---|---|---|---|
| <PostgreSQL 17> | <primary store> | `<docker compose up db>` | <one database per test worker, reset between tests> |

## 4. Test harness

<!-- tests step. One row per layer of the test strategy's "Scaffold obligations" (same layer names).
Proof: a smoke test is discovered and passes; a deliberate failing assertion fails the run; restoring it passes.
Checks: the CHK- IDs this harness can run. -->

| Layer | Tool | Command | Smoke test | Proof | Checks |
|---|---|---|---|---|---|
| <API integration> | <tool> | `<command>` | `<path>` | discovered; deliberate failure failed; restored passed | <CHK-001> |

## 5. CI

<!-- ci step. One row per job. Check name exactly as GitHub shows it. Required: yes when the default branch's
ruleset requires it. Every CHK- that the test strategy runs on PR appears here or in §4. -->

| Workflow | Job (check name) | Trigger | Runs | Required |
|---|---|---|---|---|
| `.github/workflows/sdlc-artifacts.yml` | SDLC Artifacts Gate | pull_request, merge_group, push | `check-artifacts.mjs` (report only) | no |
| `.github/workflows/security.yml` | Secret scan | pull_request, merge_group, push, schedule | gitleaks | yes |
| `.github/workflows/security.yml` | Dependency scan | pull_request, merge_group, push, schedule | osv-scanner | yes |
| `<.github/workflows/ci.yml>` | <Verify> | <pull_request, merge_group, push> | `<verify command>`; <CHK-…> | yes |

## 6. Enforcement proof

<!-- ci step. On the draft scaffold PR, after the owner approved both snapshots: push a deliberate failing
assertion (not a syntax error, a skipped job or a missing service) and see the required check fail; then push
the restored snapshot and see it pass. Link both runs. -->

| Snapshot | Commit | Check | Run | Result |
|---|---|---|---|---|
| deliberate failure | <sha7> | <Verify> | <run URL> | failed |
| restored | <sha7> | <Verify> | <run URL> | passed |

## 7. Open decisions

None.
