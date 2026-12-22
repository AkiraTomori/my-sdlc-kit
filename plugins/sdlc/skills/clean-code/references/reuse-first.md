# Reuse First

How to find what the codebase already offers before writing anything new.

## 1. Where to look, in order

1. **The design.** `design.md` §7/§8 name the modules and components the slice touches; the spec set names contracts and data. Start there.
2. **The project's patterns.** When `docs/conventions/patterns.md` has a rule for this kind of work, its *Follow* example wins over the neighbours, and its *Avoid* code is never copied.
3. **The neighbours.** Files in the same module or folder as the change: how they validate, call services, handle errors, log, and test.
4. **Shared code.** The project's shared or common packages (`shared/`, `common/`, `lib/`, `utils/`, `components/ui/`, `hooks/`, `test/helpers`, `fixtures/`, `factories/`). The scoped `AGENTS.md` and conventions often name them.
5. **By behavior, not by name.** Search for the *job*: the domain term, the error code, the route, the table, the contract `operationId`, the copy key, a literal that the new code would also use.
   ```bash
   rg -n "reset" src/ --type ts           # domain term
   rg -n "reset-link-used|RESET_LINK" .    # error type or constant
   rg -n "operationId: completePasswordReset" docs/contracts
   rg -ln "describe\(.*[Rr]eset" test/     # existing tests of the behavior
   ```
6. **The tests.** Existing fixtures, factories, builders and helpers; table-driven tests that a new case can join.
7. **Dependencies already installed.** Check the manifest before adding a library; a new dependency needs a reason and, when significant, an ADR.

## 2. The reuse ladder

Take the first rung that works:

1. **Use as is.**
2. **Use with configuration or a parameter that already exists.**
3. **Extend** the existing code in place, when the extension fits its responsibility and does not break its callers.
4. **Compose** existing pieces in a new small function.
5. **Write new**, following the shape of the closest existing example.

Do **not** bend an existing abstraction to a job it was not made for; that is worse than a small new function. Do **not** copy a block from elsewhere and edit it; reuse it or extract it.

## 3. When to extract shared code

Extract when two or more real places need the **same rule or concept** and would have to change together. Leave it duplicated when the similarity is incidental (they look alike today but change for different reasons). One occurrence plus a guess is not a reason to abstract.

## 4. Recording it

The reuse inventory has one row per need: `Need | Decision | Existing code | Why`. Decision is `reuse`, `extend` or `new`. `reuse` and `extend` name the code in backticks. `new` says what was searched and why the closest existing code does not fit; "nothing found" without the searches is not a reason.

| Work | Recorded in |
|---|---|
| Design of a slice | `design.md` §14, before approval |
| Lane B ticket | the ticket's `#### Reuse` table in `tickets.md`, written by `build prepare` with its tasks. It holds what §14 left open or what changed since; repeat no row that §14 already settles, and write `None: covered by design §14` when nothing is left |
| Lane A | the PR body, only when the change adds a helper, type, component or dependency |

Keep it true: when the build finds better code to reuse, or needs something new, change the row in the commit that does it. The review runs in another session and sees only what is recorded, and checks it against the diff.
