# Step: tests

**Produces:** a working harness for every row of the test strategy's *Scaffold obligations*, each with a smoke test and its proof; `docs/environment.md` §4 *Test harness* and the test commands in §2, in Draft.
**Owns:** test runner configuration, test folders, shared fixtures and helpers, test data reset, the smoke tests.
**Does not own:** which risks are tested and at which layer (test strategy), feature test cases (each feature's design), CI (`ci` step).

## 1. Entry check

- [ ] The owner confirmed `/sdlc:scaffold runtime`; `environment.md` §1–§3 are filled.
- [ ] `test-strategy.md` is **Approved** and lists its *Scaffold obligations*.

## 2. Read set

**Must read**
- `test-strategy.md`: §2 layers, §4 shared mechanics, §7 when to run what, §8 checks (each with its *Location*), *Scaffold obligations* and *Test data and isolation*.
- `environment.md` §1–§3; the test conventions.

**Read when**
- A harness needs real concurrency, a browser or a contract tool → the tool's documentation, checked against the version in `tech-stack.md`.

## 3. Applicability

Always applies. A layer the strategy does not name gets no harness.

## 4. Procedure

For each scaffold obligation, in the order of §8 risk:

1. **Harness.** Configure the tool from `tech-stack.md`; place tests where the conventions say; add the shared mechanics §4 names (factories, database reset, clock control) only as far as the smoke test needs them.
2. **Smoke test.** One test that exercises the layer's real boundary (a real database for integration, a real browser for E2E). Mocks are labelled as such and do not satisfy a real-boundary obligation.
3. **Proof.** Run it: it is discovered and passes. Change one assertion so it must fail and run again: the run fails *on that assertion*. Restore it and run again: it passes. Record the three results. A failure caused by anything other than the assertion is not the proof; fix the harness and repeat.
4. **Record.** Add the row to §4 with the same layer name as the obligation, the command, the smoke test path, the proof and the `CHK-` IDs this harness can run. Add or update the test commands in §2 with the SHA and result, including `verify` if it now runs more.

## 5. Self-check

- [ ] Every scaffold obligation has a §4 row with the same layer name.
- [ ] Every proof shows a deliberate assertion failure failing and its restoration passing.
- [ ] Every `CHK-` that runs on PR is runnable by a §4 harness (or is a CI-only check for the `ci` step).
- [ ] The deliberate failure is not committed in its failing state.
- [ ] `check-foundation.mjs` has run; its warnings are fixed or listed at the gate.

## 6. Gate

Present each harness with its proof, the commands, and the `CHK-` coverage. The owner **confirms**; `environment.md` stays Draft.

**Next:** `/sdlc:scaffold ci`
