# State Matrix

Every screen is designed in every state it can reach, not only the success state. Fill one matrix per screen. A state that cannot occur is written `n/a: <reason>`; leaving it out is not allowed.

| State | Trigger | Must specify |
|---|---|---|
| **initial** | first render, before any user action | default values, what is focused |
| **loading** | data or action in flight | skeleton vs spinner, what stays interactive, timeout behavior |
| **empty** | request succeeded, nothing to show | message, the next useful action (not just "No data") |
| **partial** | some data loaded, some failed or paginated | what is shown, how the rest is retried or loaded |
| **success** | action completed | confirmation, where the user goes next, focus target |
| **validation error** | client or server rejected input fields | inline message per field, summary for long forms, focus to first invalid field, input kept |
| **business refusal** | each error type from the API that the user can cause | its message (copy key), recovery action |
| **permission denied** | user lacks access | what is hidden vs shown disabled, message |
| **not found / gone** | resource missing, expired or used | message, way out |
| **conflict** | stale version, concurrent edit | what the user sees, how they reload or merge, what is kept |
| **offline / timeout / server error** | network or 5xx | message, retry, whether input is kept |
| **disabled** | action not available yet | why, and what makes it available |

Rules:

- Each state names **where focus goes** and what is **announced** to assistive technology.
- Messages are copy keys, not inline text.
- Repeated submit while a request is in flight is either prevented or harmless; say which.
- After any error, user input is kept unless the spec says otherwise.
