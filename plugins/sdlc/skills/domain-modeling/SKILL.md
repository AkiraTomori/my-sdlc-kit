---
name: domain-modeling
description: Clarify a business domain independent of technology, covering shared terms, entities and their lifecycles, invariants, ownership of each fact and boundaries between areas; use when a term, rule, lifecycle or ownership question blocks a spec or design.
argument-hint: "[term-rule-or-area]"
---

# Domain Modeling

**Invocation scope:** $ARGUMENTS. If absent, use the question raised by the calling step; ask what it is if none was given.

Produce the smallest model that settles the question at hand. A full domain model is only produced when the owner asks for one.

## Method

1. **Collect the language.** Gather the words the product, the owner and the existing code use for the concept. Where two words mean one thing, or one word means two things, list them.
2. **Define terms.** One sentence per term: what it is, what it is not. Note synonyms to avoid. If the project keeps a glossary, propose the additions or corrections to it.
3. **Identify entities and value objects.** An entity has identity and a lifecycle; a value is defined only by its attributes.
4. **Write the lifecycle.** For each entity with states: the states, the events that move between them, the guards, and what is final.
5. **State invariants.** Rules that must hold at every moment (not only after an action). For each, which entity is responsible for keeping it true. Rules that span several entities are a sign of a missing aggregate or a process that needs its own state.
6. **Assign ownership.** For each fact, the single area (feature, module, service) that owns it and may change it. Others read it.
7. **Mark boundaries.** Where a term changes meaning between areas, name the boundary and the translation.

## Output

- Terms (with rejected synonyms), entities, lifecycles, invariants with owners, ownership of facts, boundaries.
- Decisions the owner must make, each with a recommendation.

## Checklist

- [ ] Every term used in the question has one definition.
- [ ] Every lifecycle lists final states and what happens to invalid events.
- [ ] Every invariant has exactly one owner.
- [ ] No technology (tables, endpoints, classes) appears in the model.

**Handoff:** When a useful next step exists, suggest at most one matching skill with its concrete scope; in a host supporting namespaced plugin slash commands, show the exact command. Never auto-run the next skill or infer permission to merge, deploy or change persistent data.
