# Test Design Techniques

Use these to derive candidate cases from a spec, then keep only the ones that catch a realistic mistake. They are tools, not quotas.

## Equivalence partitioning

Split each input into classes the spec treats the same way; one test per class is usually enough.

> Password length rule "8 to 64 characters": classes *too short*, *valid*, *too long*, *empty*.

## Boundary value analysis

Bugs live at the edges of classes. Test at the boundary and just past it on each side.

> 7, 8 and 64, 65 characters. Expiry "30 minutes": exactly 30:00 and 30:01. Page size max 100: 100 and 101.

## Decision table

When the outcome depends on a combination of conditions, list the combinations the spec distinguishes and test each distinct outcome, not every combination.

| Signed in | Owner of the note | Note archived | Outcome |
|---|---|---|---|
| no | — | — | 401 |
| yes | no | — | 404 (existence hidden) |
| yes | yes | yes | 409 archived |
| yes | yes | no | 200 |

## State transition

From the spec's transition table (`spec.md` §6): every accepted transition, every rejected one (and that state is unchanged), duplicate events, and the unlisted-combination rule.

## Error guessing from known failure modes

Ask what commonly breaks in this kind of code:

- Missing authorization on one of several routes; reading another tenant's data.
- Partial writes on failure; nothing rolled back.
- Duplicate submissions and concurrent updates.
- Time: time zones, daylight-saving days, "now" taken twice in one operation.
- Text: empty, whitespace, very long, non-Latin, emoji, right-to-left.
- Numbers: zero, negative, rounding, currency precision.
- Collections: empty, one, many, more than one page.
- External dependency slow, failing or returning malformed data.

## Pairwise (when there are many independent options)

When several independent settings interact weakly, test each pair of values at least once instead of every combination. Use only when the spec really has many independent options.

## Choosing the level

| Behavior | Lowest useful level |
|---|---|
| A pure rule with many cases | unit, table-driven |
| Persistence, ownership, constraints, concurrency, error mapping | API or service integration with the real database |
| Screen states, what is sent, focus, accessibility | component |
| The slice's main journey end to end | one E2E test (the gate) |

Cover each behavior once, at its lowest useful level. A higher level adds only what it alone can show (real wiring, real browser, several processes).
