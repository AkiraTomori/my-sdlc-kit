<!--
Template for docs/architecture/README.md. Written by /sdlc:architect domain; later steps add their links.
The validator reads the Status line and the Blueprint set table. Remove these comments.
-->
# Architecture: <Product name>

> **Status:** Draft
> **Owner:** <person or role>

## 1. Documents

| Document | Owns | Status |
|---|---|---|
| [domain-model.md](domain-model.md) | language, areas, invariants | see file |
| [system-design.md](system-design.md) | drivers, building blocks, quality scenarios | see file |
| [tech-stack.md](tech-stack.md) | technologies and versions | see file |
| [database-design.md](database-design.md) | data model and integrity | see file |
| [decisions/](decisions/) | ADRs | see each file |
| [../ui/README.md](../ui/README.md) | global UI rules and prototype | see file |
| [../conventions/](../conventions/) | engineering rules and test strategy | see each file |

## 2. Blueprint set

| Step | Applicability | Basis |
|---|---|---|
| system | Required | <e.g. backend API with an external payment provider> |
| data | Required | <e.g. the product owns member and order data> |
| ui | Required | <e.g. web client for members> |
