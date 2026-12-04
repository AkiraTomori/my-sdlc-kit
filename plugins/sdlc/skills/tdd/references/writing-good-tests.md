# Writing Good Tests

## Shape

- **One behavior per test.** The name states it in domain words and, where useful, its AC: `"refuses a used reset link and keeps the password (AC-002)"`.
- **Arrange, act, assert** are visible. Helpers and builders remove noise, never the point of the test.
- **Expected values written out**, derived from the spec. Do not compute them with the code under test or a copy of its logic.
- **Assert outcomes at the seam**: the response, the visible state, the stored record that the contract exposes, the message the user sees. Not private functions, call counts or internal structure.
- **State what did not change** for refusals: the password is unchanged, no row was written, no email was sent.

## Data and isolation

- Build only the data the test needs, with factories or builders the project already has.
- Each test sets up its own state and does not depend on another test's order or leftovers.
- Use the real database for persistence and concurrency behavior; reset it between tests the way the project already does.
- Fix time and randomness: inject a clock, seed generators. Never `sleep` to wait for something; wait for the condition.

## Test doubles

- Replace only what you do not own or cannot run (payment provider, email gateway, clock). Prefer the project's existing fakes.
- A double must behave like the real thing for the cases the test uses: same error types, same shapes, taken from the contract or real samples.
- Too many doubles in one test means the seam is wrong; test at a different boundary.

## Table-driven tests

Use a table when cases differ only in input and expected output. Each row has a readable label. Do not hide different behaviors behind one table.

## Reliability

- A flaky test is a bug. Find the cause (shared state, time, ordering, real network) and fix it; do not retry until green.
- A test that cannot fail is worse than no test: check it fails when the behavior is broken (RED, or a quick mutation).

## Smells

Long setup; assertions on mocks only; many assertions about unrelated things; names like `test1` or `works`; commented-out tests; `skip` without an issue link; snapshot tests of large structures nobody reads.
