# Security Controls

Use only the sections the change's boundaries need. "Look for" lists the usual ways the control turns out to be missing.

| # | Control | What must hold | Look for |
|---|---|---|---|
| 1 | Authentication | Every non-public entry point establishes who is calling before it does anything. Sessions and tokens are random, expire, and are invalidated on logout and credential change. | A new route outside the authenticated group; a token compared with `==`; a signature decoded but not verified; an algorithm taken from the token |
| 2 | Authorization | The server decides, per request, whether **this** caller may do **this** action on **this** record. | A record loaded by ID without the owner or tenant in the condition; a role check only in the UI; list, export, search and background paths that skip the check the detail path has |
| 3 | Input | Type, length, range and format are checked at the boundary against an allow-list; unknown fields are rejected or ignored on purpose. | A request body spread into a model (mass assignment); unbounded strings, arrays, page sizes, file sizes; a regular expression with nested repetition on user input |
| 4 | Injection | Values reach interpreters as data: parameterized queries, argument arrays, encoding for the output context. | String-built SQL, shell, template, header or log lines; raw HTML APIs; `eval`; deserializing untrusted data |
| 5 | Files, paths and outgoing requests | A user value cannot choose an arbitrary path or host. | `..` or absolute paths joined to a base; archive entries written unchecked; a URL fetched for the user that can reach internal addresses, also after a redirect; upload type trusted from the client |
| 6 | Disclosure | Responses, errors, logs and timing reveal only what the spec allows. | Different answers for existing and unknown accounts; stack traces; whole records serialized; personal data or tokens in logs, URLs or analytics |
| 7 | Browser | State-changing requests cannot be forged from another site; cookies are `HttpOnly`, `Secure`, `SameSite`. | Cookie authentication without CSRF protection; reflected or `*` CORS origin with credentials; open redirect; tokens in `localStorage` |
| 8 | Abuse and replay | Expensive, guessable or money-moving operations are limited, and safe to repeat. | No rate limit on login, reset, codes or invitations; a webhook without signature, timestamp or replay check; check-then-act without a lock or conditional write |
| 9 | Secrets and cryptography | Secrets come from the environment or a secret store; passwords use a slow hash; random values come from a cryptographic source; no home-made cryptography. | A key in code, a fixture, the client bundle or a build log; a default secret when the variable is unset; `Math.random` for tokens; a fast hash for passwords |
| 10 | Workflows and infrastructure | Untrusted code never runs with credentials; permissions are the least needed; third-party actions are pinned to a commit. | `pull_request_target` checking out the PR; an event field interpolated into a script; a broad token; a container running as root; a public bucket or port |

## Tests worth asking for

A control without a test disappears in the next refactoring. Expect at least: another user's record is refused, for read and for write; an anonymous call is refused; the refusal changes nothing; the limit triggers; a replay has no second effect. A missing one is a **Should fix** test finding even when the code is right.
