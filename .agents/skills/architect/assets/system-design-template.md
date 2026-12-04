<!--
Template for docs/architecture/system-design.md. Written by /sdlc:architect system. Structure follows arc42, views follow C4.
The validator reads the Status line and each "### DRV-NN:" heading with its Source / Addressed by / Verified by fields,
and checks that every QR- in the PRD appears somewhere in this document. Remove these comments.
-->
# System Design: <Product name>

> **Status:** Draft
> **Owner:** <person or role>

## 1. Architectural drivers

### 1.1 Drivers

#### DRV-01: <name>

- **Source:** <QR-, CON-, REQ-, UJ- IDs>
- **Priority:** High | Medium | Low
- **Addressed by:** <ADR-NNN or section §N>
- **Verified by:** <QS-NN | FF-NN | review rule>

### 1.2 Quality requirements without architectural impact

- <QR-NN>: <why no architectural decision is needed>

## 2. Context

```mermaid
flowchart LR
  user([Member]) --> app[Product]
  app --> ext[(External provider)]
```

| Neighbour | Interaction | Trust boundary |
|---|---|---|
| <Member> | <uses the web client> | <public internet> |

## 3. Solution strategy

| Driver | Approach | Decision |
|---|---|---|
| DRV-01 | <…> | ADR-001 |

## 4. Building blocks

| Block | Responsibility | Owns data | Interface | Domain areas |
|---|---|---|---|---|
| <API> | <…> | <…> | <HTTP, see docs/contracts> | <Accounts> |

**Dependency rules:** <e.g. web → API only; modules call each other only through their public module>.

## 5. Runtime scenarios

### <Scenario: duplicate payment callback>

<Numbered walk through the blocks, including what fails and how it recovers.>

## 6. Deployment

| Environment | Where each block runs | Configuration | Release |
|---|---|---|---|
| <production> | <…> | <env vars, secrets store> | <…> |

## 7. Crosscutting concepts

- **Errors:** <…>
- **Logging and tracing:** <…>
- **Authentication and authorization:** <…>
- **Configuration and secrets:** <…>
- **Time, IDs, i18n:** <…>

## 8. Quality scenarios and fitness functions

### QS-01: <quality and condition>

- **Driver:** DRV-01
- **Stimulus and source:** <…>
- **Environment:** <…>
- **Response:** <…>
- **Measure:** <threshold>

### FF-01: <protected property>

- **Driver:** <DRV-NN>
- **Measures:** <…>
- **Threshold:** <…>
- **Runs:** <PR | nightly | release>

## 9. Risks and technical debt

| Risk | Impact | Mitigation |
|---|---|---|
| <…> | <…> | <…> |

## 10. Open decisions

None.
