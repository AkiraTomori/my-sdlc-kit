# Notes — Test strategy

> **Status:** Approved 2026-11-28 (owner)
> **Owner:** owner

## 8. Risk and check catalogue

| Check | Risk and source | Layer | Boundary exercised | Pass criterion | Runs | Tool | Location |
|---|---|---|---|---|---|---|---|
| CHK-001 | search latency, QS-01 | performance | staging | p95 ≤ 1 s | nightly | k6 | `perf/search.k6.js` |
| CHK-002 | module boundaries, FF-01 | static | source | no cross-module imports | PR | eslint | `eslint.config.js` boundary rule |

### Scaffold obligations

| Layer | What scaffold sets up | Proof required |
|---|---|---|
| static | eslint with the module boundary rule | a violation fails the run; removing it passes |

### Test data and isolation

| Layer | Fixtures and data | Real or substituted dependencies | Isolation and reset |
|---|---|---|---|
| static | none | none: source files only | none needed |
