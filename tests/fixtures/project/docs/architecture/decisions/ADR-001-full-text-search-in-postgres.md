# ADR-001: Use PostgreSQL full-text search

> **Status:** Approved 2026-11-24 (owner)
> **Owner:** owner

## Drivers

- DRV-01
- CON-01

## Considered options

### PostgreSQL full-text search

- **Good:** no extra service
- **Bad:** weaker ranking

### Dedicated search engine

- **Good:** better ranking
- **Bad:** another service to run

## Decision

PostgreSQL full-text search.
