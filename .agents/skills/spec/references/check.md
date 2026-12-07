# Step: check

**Produces:** no artifact. A consistency report in the response.
**Owns:** the decision that the feature's specification set is complete and consistent enough for `/sdlc:plan <FEAT> strategy`.

## 1. Entry check

- [ ] `spec.md` is **Approved**.
- [ ] Every step marked *Required* in `spec.md` §11 has an **Approved** artifact.

## 2. Read set

Every artifact in the feature folder, the contract operations listed in `api.md` §3, and the project's *Project records* in `AGENTS.md`.

## 3. Procedure

1. Run `node <sdlc-kit>/plugins/sdlc/scripts/check-spec.mjs <feature-folder>` and report its full output. If Node is not available, perform its checks by hand and say so.
2. Check what the validator cannot:
   - **Terminology:** each domain term means the same thing in every artifact and matches the glossary.
   - **Outcome agreement:** for each AC with several layer tags, its outcome is the same in every artifact (e.g. the refusal in `spec.md`, the error type in `api.md`, the state in `ui.md`, the invariant in `data-impact.md`).
   - **No orphans:** every operation, stored field, error type and screen traces back to an AC, FR or NFR.
   - **Freshness:** no downstream artifact was approved before the latest amendment of an artifact it cites.
   - **Open decisions:** no blocking `OD` remains in any artifact.
3. Classify each problem found as **Blocker** (the set contradicts itself or misses a required coverage), **Should fix**, or **Deferred**, following [Lanes and Stages §5](../../../references/lanes-and-stages.md#5-finding-classes).

## 4. Result

- No Blocker → result *approved*; the specification set is ready for design. `Next: /sdlc:plan FEAT-NNN strategy`.
- Any Blocker → result *blocked*. `Next` is the step that owns the first Blocker (for example `/sdlc:spec FEAT-NNN api`), which handles it as an amendment.

This step changes no file. It does not record anything in the artifacts.
