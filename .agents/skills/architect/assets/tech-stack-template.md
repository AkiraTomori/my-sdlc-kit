<!--
Template for docs/architecture/tech-stack.md. Written by /sdlc:architect stack.
The validator reads each "### STK-NN:" heading: "Candidates:" must list at least two (comma-separated), or start with
"Only:" followed by the reason; "Decided by:" ADR IDs must exist. Remove these comments.
-->
# Technology Stack: <Product name>

> **Status:** Draft
> **Owner:** <person or role>

## 1. Release units

| Unit | Role | Building blocks |
|---|---|---|
| <api> | <HTTP API and workers> | <API, Worker> |

## 2. Choices

### STK-01: <unit>: <concern, e.g. runtime and framework>

- **Choice:** <technology and version>
- **Candidates:** <A>, <B>
- **Hard constraints:** <A: meets all | B: fails CON-02 (reason) | unverified: …>
- **Comparison:** <criterion: A Strong (reason), B Adequate (reason); …>
- **Facts checked:** <version, support end, licence; source and date | unverified>
- **Serves:** <DRV-NN, building block>
- **Decided by:** <ADR-NNN | this document>
- **Revisit when:** <measurable trigger>

## 3. Client design

<Frontend-only products: rendering and routing, state ownership, client storage, browser security, provider integration. Otherwise: "See system design §4.">

## 4. Compatibility

- **Runtime and browser matrix:** <…>
- **Version pinning:** <lockfile, engines, tool versions>
- **To be shown working at scaffold:** <build, start, test commands per unit>

## 5. Open decisions

None.
