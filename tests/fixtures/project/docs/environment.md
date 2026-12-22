# Notes — Environment

> **Status:** Approved 2026-11-30 (owner)
> **Owner:** owner
> **Base:** 4444444444444444444444444444444444444444

## 1. Layout

| Unit | Folder | Building block | Scoped AGENTS.md |
|---|---|---|---|
| web | `apps/web` | system-design §3 web application | no |

## 2. Commands

| Purpose | Command | Verified at | Result |
|---|---|---|---|
| setup | `npm ci` | 5555555 | passed |
| run | `npm run dev` | 5555555 | passed |
| inner loop | `npx vitest run <file>` | 5555555 | passed |
| verify | `npm run verify` | 5555555 | passed |

## 3. Services

None.

## 4. Test harness

| Layer | Tool | Command | Smoke test | Proof | Checks |
|---|---|---|---|---|---|
| static | eslint | `npm run lint` | `eslint.config.js` boundary rule | discovered; deliberate failure failed; restored passed | CHK-002 |

## 5. CI

| Workflow | Job (check name) | Trigger | Runs | Required |
|---|---|---|---|---|
| `.github/workflows/sdlc-artifacts.yml` | SDLC Artifacts Gate | pull_request, merge_group, push | `check-artifacts.mjs` (report only) | no |
| `.github/workflows/ci.yml` | Verify | pull_request, merge_group, push | `npm run verify`; CHK-002 | yes |
| `.github/workflows/security.yml` | Secret scan | pull_request, merge_group, push, schedule | gitleaks | yes |
| `.github/workflows/security.yml` | Dependency scan | pull_request, merge_group, push, schedule | osv-scanner | yes |

## 6. Enforcement proof

| Snapshot | Commit | Check | Run | Result |
|---|---|---|---|---|
| deliberate failure | 6666666 | Verify | https://github.com/example/notes/actions/runs/1 | failed |
| restored | 7777777 | Verify | https://github.com/example/notes/actions/runs/2 | passed |

## 7. Open decisions

None.
