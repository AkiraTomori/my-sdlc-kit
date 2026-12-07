# Test Plan Format

The test plan lives in the response (or the PR), not in a project document. It is the working record of the TDD cycles: read it at the start of every cycle and after a resume.

## Plan

```markdown
## Test plan: FEAT-003 slice "complete password reset"

Seam: `POST /password-resets/{token}/complete` (API integration, real database); `ResetLink.complete()` (unit)
Commands: focused `pnpm --filter api test -- reset`; gate `pnpm verify`
Pre-existing failures: none

| ID | Behavior (domain words) | Source | Level | Example → expected | Catches | Test (extend / new) | Method | Status |
|---|---|---|---|---|---|---|---|---|
| T1 | Existing sign-in still works with the old password before reset | regression | API | sign in with old → 200 | reset changes password too early | extend `auth.spec.ts` "sign in" | test-first | pending |
| T2 | A valid link sets the new password | AC-001, FR-003 | API | link L1, "N3w-pass!" → 204; sign in with new → 200 | password not saved | new `password-reset.spec.ts` | test-first | pending |
| T3 | A used link is refused and the password is unchanged | AC-002, BR-001 | API | complete L1 twice → second 410 reset-link-used; old password still fails | second use accepted | `password-reset.spec.ts` | test-first | pending |
| T4 | Link expires after 30 minutes | BR-001 | unit | issued 10:00, used 10:30 → ok; 10:30:01 → expired | off-by-one at the limit | new table in `reset-link.test.ts` | test-first | pending |
| T5 | Two concurrent completions: exactly one succeeds | spec §6 concurrent | API | two parallel requests → one 204, one 410 | missing conditional update | `password-reset.spec.ts` | test-after (design §10: race needs the real lock in place first) | pending |
| T6 | The reset email reads correctly in the brand layout | AC-001 | manual | open the email in the mail catcher → layout and copy match `ui.md` §6 | broken template | — | manual (verifier: owner) | pending |

Not tested: email delivery to a real inbox (external; covered by contract test of MailService).
Needs confirmation: none.
Differences from design §10: T5 added (design listed concurrency under data checks only).
```

Column rules:

- **Source** is an AC, FR, BR, rule section or "regression". No source → no test.
- **Example → expected**: concrete input and an expected value derived from the source, not computed by the code under test.
- **Catches**: the realistic wrong change this test detects. If you cannot name one, drop the test.
- **Test**: the existing file and test or table to extend, or `new <file>` with a reason when nothing existing fits.
- **Method** comes from design §10: `test-first` (default: observe the intended failure, then implement), `test-after` (implement first, then add the agreed tests before the gate), or `manual` (the agreed procedure, run and confirmed by the named verifier). A method other than the design's, or a reason the design does not give, is a difference shown at the gate, not a silent change.
- **Status**: `pending` → `red` → `green` → `done`, or `dropped (reason)`, `needs-confirmation (question)`. A `manual` item is `done` only when its verifier confirmed it; until then it is `awaiting <verifier>`, and the review record's *Manual checks* table carries the confirmation.

## Cycle record

Keep per item: the RED command and its failure message, the GREEN command and result, and `refactor: <what changed | none needed>`.

## Summary

```markdown
## TDD summary: <change>

Outcome: completed | partial | blocked — <done>/<total> items
Final gate: <command> → <pass | fail | not run (reason)> at <SHA>

| ID | RED | GREEN | Refactor |
|---|---|---|---|
| T3 | `pnpm … -t "used link"` → expected 410, got 204 | → pass | extracted `isUsable(link, now)` |

Sensitivity review (reasoning | tool):
| Behavior | Mutation | Caught by |
|---|---|---|
| expiry limit | `<` instead of `<=` | T4 row "10:30:00" |

Added during the loop: <ID — source | none>
Dropped: <ID — reason | none>
Not tested: <behavior — reason | none>
Pre-existing failures: <list | none>
Refactoring suggestions outside the touched code: <list | none>
```
