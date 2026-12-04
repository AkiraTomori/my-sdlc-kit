# Readability

Defaults for readable code. The project's conventions (`docs/conventions/`, `CV-` rules) and the style of the surrounding code win over anything here.

## Names

- Use the domain glossary's words. `PasswordReset`, not `TokenRecord`; `member`, not `user`, if the glossary says member.
- Name by role, not type: `expiresAt`, not `date2`; `pendingInvites`, not `list`.
- Booleans read as questions: `isExpired`, `hasAccess`, `canEdit`.
- Functions are verbs that state their effect: `markLinkUsed`, `findActiveMember`. A function named `get…` does not write.
- No abbreviations the team does not already use.

## Functions

- One job, one level of abstraction. A function that validates, queries, maps and formats is four functions.
- Guard clauses for preconditions and errors first; the main path is not nested.
- Few parameters. Values that always travel together become one object or type.
- No boolean parameters that switch behavior; two functions or an explicit option name.
- Pure where possible; side effects at the edges (handlers, repositories, adapters).

## Control flow and data

- Prefer early return to `else` after `return`.
- No nested ternaries. Name an intermediate value instead of a long expression.
- Make invalid states unrepresentable when the language allows (enums, discriminated unions, value types) instead of checking strings everywhere.
- Handle every case of an enum or union explicitly; fail loudly on the impossible one.

## Errors

- Use the project's error types and the contract's error types (`api.md` §4).
- Never swallow an error. Catch only to add context, translate across a boundary, or recover as specified.
- Do not leak internals (stack traces, SQL, other users' data) across a trust boundary.

## Comments and dead code

- Comments explain **why** (a constraint, a workaround with its issue link, a non-obvious invariant), not **what** the code says.
- Delete dead code, unused exports and commented-out blocks; history keeps them.
- No TODO without an issue reference.

## Size

Size limits are signals, not rules. A function longer than a screen, a file mixing several responsibilities, or a component with many props is worth a second look, and splitting only when the parts have names of their own.

## Tests are code too

- One behavior per test; the test name states it in domain words.
- Arrange–act–assert visible in the test; helpers hide noise, not the point.
- Expected values written out, not recomputed with the production logic.
