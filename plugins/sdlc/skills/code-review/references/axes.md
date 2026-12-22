# Review Axes

Apply after spec compliance. For each axis, look only where the diff gives a reason to; report evidence, not suspicion.

## Correctness

- Logic errors: wrong condition, off-by-one at limits, wrong default, unhandled enum or union case.
- Error paths: exceptions swallowed, partial writes without rollback, retries that duplicate effects.
- Time and text: time zones, "now" read twice, rounding, empty or very long input.

## Security and privacy

The method and the full control list are in [security-review](../../security-review/SKILL.md). As a minimum:

- Authorization on every entry point, including the ones that look internal; object-level checks (can this user act on **this** record?).
- Input validated at the boundary; output encoded for its context (HTML, SQL, shell, URLs).
- Secrets never in code, logs, errors or the client bundle.
- Responses do not reveal what the spec says must stay hidden (existence, counts, timing).
- New dependencies: maintained, licensed compatibly, not pulling in known vulnerabilities.

## Data integrity and concurrency

- Invariants hold under concurrent requests, not only sequentially.
- Transactions cover exactly the operations that must succeed or fail together.
- Migrations safe for existing rows; no destructive step without the approved recovery path.

## Tests

- **Missing**: an AC, rule or refusal without a test at its planned level; a bug fix without a regression test.
- **Weak**: assertions that cannot fail, assertions only on mocks, expected values computed by the code under test, no "unchanged" assertion on refusals.
- **Redundant**: the same behavior proven again at a higher level without a reason; new files or helpers where an existing test or fixture fits (`test-strategy.md` §3).
- **Flaky risks**: sleeps, real time, real network, order dependence.

## Maintainability and reuse

- New helper, type, component or client that duplicates existing code (search for it; cite the existing one).
- The diff against the reuse decisions (`design.md` §14, the ticket's `#### Reuse`): code marked *reuse* or *extend* that the diff does not use; new code no row explains; a *new* row whose search missed code you can find. In a design review, open each named path and check it does what the row says.
- A business rule implemented in two places.
- Unclear names that disagree with the glossary; functions doing several things; deep nesting; dead code; comments that restate code.
- Speculative generality: options, layers or interfaces nothing uses.
- Inconsistent with the surrounding code's patterns without a reason.

## Conventions

Each `CV-` rule that applies to the touched paths, and module dependency rules from the system design. Cite the rule ID.

`CV-PAT-` rules (`patterns.md`): open the *Follow* example and compare. When a change copied an older way that no rule covers, report the finding and suggest a pattern rule to the owner (`/sdlc:architect conventions`); do not write it during the review.

## Performance

Only where a `QR-`/`QS-`/`FF-` applies or the change obviously harms it: N+1 queries, unbounded lists, missing index for a new access pattern, large client bundles, work on the hot path.

## Compatibility and operability

Breaking changes to a published contract without approval; configuration added without documentation or default; errors that cannot be diagnosed from logs; feature behavior that cannot be turned off when the design says it should.
