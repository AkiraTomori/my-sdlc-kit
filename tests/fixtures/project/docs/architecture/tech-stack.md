# Technology Stack: Notes

> **Status:** Approved 2026-11-25 (owner)
> **Owner:** owner

## 2. Choices

### STK-01: api: runtime and framework

- **Choice:** Node.js 22 with Fastify
- **Candidates:** Node.js + Fastify, Node.js + Express
- **Version:** Node.js 22.x LTS, Fastify 5.x
- **Pinned by:** `engines` and `.nvmrc`; `package-lock.json`
- **Runs on:** container on the team's VM in staging and production; local Node in development and CI
- **Facts checked:** Node.js 22 LTS until 2027-04-30 (nodejs.org release schedule, checked 2026-11-24)
- **Decided by:** this document

### STK-02: api: database

- **Choice:** PostgreSQL 17
- **Candidates:** Only: mandated by ADR-001
- **Version:** 17.x
- **Pinned by:** image `postgres:17.2` by digest in compose; the managed service's major version 17
- **Runs on:** managed PostgreSQL in staging and production (provider upgrades minors only); a container locally and in CI
- **Facts checked:** PostgreSQL 17 supported until 2029-11-08 (postgresql.org versioning policy, checked 2026-11-24)
- **Decided by:** ADR-001
