# Requirement Writing

Rules for writing product-level requirements in the PRD. Feature-level rules and acceptance criteria follow the spec skill's [Acceptance Criteria guide](../../spec/references/acceptance-criteria.md).

## 1. Strength words

Use upper-case **MUST / MUST NOT** for obligations, **SHOULD / SHOULD NOT** for recommendations with an understood exception, **MAY** for optional capability (as in RFC 2119 / RFC 8174). Define this convention once in the PRD glossary. Do not use "shall", "will" or "needs to" for obligations.

## 2. Shape of a requirement

```
<Subject> MUST <one observable obligation> [when <condition>].
- Supports: <UJ-NN, G-NN, or CON-NN with a one-line reason>
- Verification basis: <observable outcome, inspection or analysis>
```

1. **One obligation per ID.** Split obligations that can change or fail independently; keep a condition with its outcome.
2. **Explicit subject.** "The system", "A signed-in member", "An administrator", never an implied one.
3. **Observable.** A tester or a user can tell whether it holds without reading the code.
4. **Bounded.** No "etc.", "and so on", "all relevant". List the members or name the rule that decides membership.
5. **Outcome, not design.** "MUST let a member export their data in a machine-readable format", not "MUST provide a CSV endpoint". A design element is allowed only when it is an imposed constraint (`CON-`) with authority.
6. **Denials and recovery count.** Who may not do something, what happens on failure, and what the user can do next are requirements when users would notice them.

## 3. Quality requirements (`QR-`)

A quality requirement needs all of: the quality, the subject, a measurable target, the unit, the population or load, the conditions and the measurement window or percentile.

- Weak: "The site MUST be fast."
- Strong: "Search results MUST be shown within 1 s at the 95th percentile for signed-in users on the supported networks, measured over each calendar week."

Categorical qualities need no number: "A member MUST NOT be able to read another member's private notes."

## 4. Numbers and evidence

- Never invent a baseline, target, user count, benchmark or legal obligation. A new capability has **no** baseline, not a baseline of zero: write the collection plan.
- Distinguish measured values, owner-set targets and hypotheses. Hypotheses are `A-` entries.
- Precision must match evidence: "about 500 members" when that is what is known.

## 5. Traceability

| From | To | Field |
|---|---|---|
| `UJ-` | `G-` | `Supports:` |
| `REQ-`, `QR-` | `UJ-`, `G-` or `CON-` | `Supports:` |
| `SC-` | `G-` | `Measures:` |
| feature (`FEAT-`) | `REQ-`, `UJ-` | `Covers:` in the catalog |
| feature `FR-`/`BR-`/`NFR-` | `REQ-`, `QR-` | `Source:` in `spec.md` |

Check both directions: no goal without a metric, no journey without a requirement, no requirement without support.

## 6. Smells

"user-friendly", "intuitive", "seamless", "robust", "scalable", "modern", "secure" (without saying against what), "as needed", "where appropriate", "support for X" (support how?), a requirement that names a library or screen layout.
