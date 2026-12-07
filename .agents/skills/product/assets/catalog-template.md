<!--
Template for docs/features/catalog.md. Written by /sdlc:product catalog.
One "### FEAT-NNN: title" heading per feature, in delivery order. The validator reads the Status line, the
headings and every field below; Beneficiary, Excludes, Demonstration and Quality are required once Approved.
Quality is "none" or "QR-NN: contribution" with QR- IDs from the PRD. Remove these comments.
-->
# Feature Catalog: <Product name>

> **Status:** Draft
> **Owner:** <person or role>
> **PRD:** [PRD.md](../product/PRD.md)

## 1. Priority scale

- **P1:** <meaning, e.g. needed for the first release goal>
- **P2:** <…>
- **P3:** <…>

## 2. Features

### FEAT-001: <title>

- **Outcome:** <what the beneficiary can do or observe; scope qualifiers>
- **Beneficiary:** <role>
- **Excludes:** <what this feature does not do>
- **Demonstration:** <one end-to-end scenario through the real entry point>
- **Covers:** REQ-001, UJ-01
- **Quality:** <QR-NN: this feature's contribution | none>
- **Depends on:** none
- **Priority:** P1: <goals or metrics it moves>
- **Folder:** `docs/features/FEAT-001-<slug>/`

### FEAT-002: <title>

- **Outcome:** <…>
- **Beneficiary:** <…>
- **Excludes:** <…>
- **Demonstration:** <…>
- **Covers:** <REQ-, UJ- IDs>
- **Quality:** none
- **Depends on:** FEAT-001: <what it needs from FEAT-001>
- **Priority:** P2: <reason>
- **Folder:** `docs/features/FEAT-002-<slug>/`

## 3. Dependency graph

```mermaid
flowchart LR
  F001["FEAT-001"] --> F002["FEAT-002"]
```

## 4. Open decisions

None.
