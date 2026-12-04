# System Design: Notes

> **Status:** Approved 2026-11-24 (owner)
> **Owner:** owner

## 1. Architectural drivers

### 1.1 Drivers

#### DRV-01: Fast search

- **Source:** QR-01
- **Priority:** High
- **Addressed by:** ADR-001
- **Verified by:** QS-01

#### DRV-02: One developer can run it

- **Source:** CON-01
- **Priority:** High
- **Addressed by:** §4 modular monolith
- **Verified by:** FF-01

## 8. Quality scenarios and fitness functions

### QS-01: Search under load

- **Driver:** DRV-01
- **Measure:** p95 ≤ 1 s

### FF-01: Module boundaries hold

- **Driver:** DRV-02
- **Runs:** PR
