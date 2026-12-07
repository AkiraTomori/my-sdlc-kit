# Notes — Test strategy

> **Status:** Approved 2026-11-28 (owner)
> **Owner:** owner

## 8. Risk and check catalogue

| Check | Risk and source | Layer | Boundary exercised | Pass criterion | Runs | Tool |
|---|---|---|---|---|---|---|
| CHK-001 | search latency, QS-01 | performance | staging | p95 ≤ 1 s | nightly | k6 |
| CHK-002 | module boundaries, FF-01 | static | source | no cross-module imports | PR | eslint |

### Scaffold obligations

| Layer | What scaffold sets up | Proof required |
|---|---|---|
| static | eslint with the module boundary rule | a violation fails the run; removing it passes |
