# Patterns: which existing code to imitate

**Produces:** `docs/conventions/patterns.md` from [patterns-template.md](../assets/patterns-template.md). Optional, and usually written after the first features exist.
**Owns:** for a kind of work the code does in more than one way, the example to follow and the older way to avoid.
**Does not own:** rules that need no example (the other convention files), decisions (ADRs), where things are. An agent finds files by searching; a stored map of them goes stale and costs context in every session.

## When a rule earns its place

All three hold:

1. The code shows two or more ways to do the same kind of work, and a reader cannot tell which one is current.
2. There is evidence that it matters: a review finding that a change followed the wrong example, or the owner's own statement. A pattern the agent merely noticed is a question for the owner, not a rule.
3. No linter, type or shared helper can enforce it instead. If one can, propose that.

## Procedure

1. Collect the candidates: review findings under *Maintainability and reuse*, and what the owner names. For each, search for every way the code does that work and open the files.
2. Propose one example per kind of work: covered by tests, consistent with the ADRs and `CV-` rules, and small enough to read whole. The owner chooses.
3. Write the rule. Every *Avoid* says what to use instead. Remove a rule once the older code it warns about is gone.
4. Run `check-foundation.mjs` and report its output. It checks the fields and warns about paths that no longer exist. It cannot tell that an example's content has changed: open each example whenever the file is revised.

## Gate and publication

The owner approves the rules; set `Status: Approved YYYY-MM-DD (<owner>)`, and a new date after each change. This file is outside the blueprint's approval order, so changing it does not reopen the test strategy or the environment. After the blueprint is merged it goes through its own branch, `docs/patterns`, with a PR.
