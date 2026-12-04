# Step: proposal

**Produces:** `docs/product/proposal.md` from [proposal-template.md](../assets/proposal-template.md).
**Owns:** the problem worth solving, the evidence for it, the hard constraints, the product directions considered (`OPT-NN`), how they compare, and the one direction chosen.
**Does not own:** requirements (PRD), features (catalog) or any technical design.

## 1. Entry check

- [ ] The owner has supplied an idea, a problem, notes or an existing document. If there is nothing to work from, ask for it; do not invent a product.
- [ ] If `proposal.md` is **Approved**, this run is an amendment ([Workflow Control §7](../../../references/workflow-control.md#7-amending-an-approved-artifact)). Changing the chosen direction invalidates the PRD.

## 2. Read set

**Must read**
- Everything the owner supplied for this product.
- The project's `AGENTS.md` (language, owners).

**Read when**
- The repository already contains a product (code, docs) → its README and existing product documents, to record what exists today.
- The owner names competitors, regulations or partners → record them as the owner states them. Check facts that are public and stable only when a tool for it is available, and cite the source.

## 3. Applicability

Always applies to a new product. For a project that already has an approved PRD, run it only when the product direction itself is being reconsidered.

## 4. Procedure

1. **Problem (§1).** Who has the problem, in what situation, what it costs them today, and why now. Separate **evidence** (observed, with source) from **belief** (owner hypothesis). Each belief that the direction depends on becomes an assumption in §6.
2. **Settle the frame before options.** Agree with the owner on: target users, the outcome that would count as success, hard constraints (budget, deadline, team, law, platform mandates) and explicit non-goals. With three or more open items, run a [grill](../../grill/SKILL.md) round. Record them in §2 and §3.
3. **Generate options (§4).** Write **two to four genuinely different directions**, each an `OPT-NN`: who it serves, the core capability, what it deliberately leaves out, and the riskiest assumption it makes. Options that differ only in features or polish are one option. "Do nothing / keep today's workaround" is a valid option when it is realistic.
4. **Screen hard constraints.** Mark each option *meets*, *fails* or *unverified* against every hard constraint in §3. A failing option stays in the document, marked eliminated with the reason.
5. **Compare (§5).** Agree the criteria with the owner before scoring (for example: value to the target user, evidence strength, effort and time to first outcome, risk, fit with constraints). Rate each surviving option **Strong / Adequate / Weak / Unknown** per criterion with a one-line reason. Do not add up scores; explain where criteria disagree.
6. **Recommend and decide (§7).** Recommend one option, state what evidence would change the recommendation, and the cost of not choosing it. The owner chooses. Record the chosen `OPT-NN`, the date and the deciding reasons. Use [sign-off](../../sign-off/SKILL.md) if the choice is hard to frame.
7. **Consequences (§8).** What the choice puts in and out of scope for the PRD, and which assumptions must be validated, by whom and when.

## 5. Self-check

- [ ] Evidence and belief are separated, and each belief the choice rests on is an `A-` with a validation plan.
- [ ] At least two options are genuinely different; each has its riskiest assumption.
- [ ] Every option is screened against every hard constraint.
- [ ] Criteria were agreed before rating; every rating has a reason; Unknown is used instead of guessing.
- [ ] The decision names exactly one existing `OPT-NN`, and its reasons.
- [ ] No technology is chosen, except as an imposed constraint.
- [ ] `check-foundation.mjs` passes, or its absence is reported.

## 6. Gate

Present the options, the screening, the comparison and the recommendation. Ask the owner to choose and to approve the document. On approval, set `Status: Approved YYYY-MM-DD (<owner>)`.

**Next:** `/sdlc:product prd`.
