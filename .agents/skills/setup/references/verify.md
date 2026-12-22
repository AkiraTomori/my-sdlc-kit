# Step: verify

**Produces:** a readiness report. Read-only: it fixes nothing in the repository and changes no GitHub setting without the owner's authorization for that change.

## 1. Choose the route

| Route | When | Scope |
|---|---|---|
| First setup | the setup PR is open or was just merged | everything below |
| Joining | setup is on the default branch and someone new starts | everything below; a problem in a shared file is reported to the owner, not fixed locally |

## 2. Procedure

1. **Machine.** `node --version` (18 or later), `git --version`, `gh auth status`; `git submodule update --init` when the kit is not checked out; `claude plugin list` shows `sdlc@sdlc-kit` enabled once, and no second `sdlc` plugin from an older copy.
2. **Project and GitHub.** `node <sdlc-kit>/plugins/sdlc/scripts/check-setup.mjs --remote .`. Report its output as it is. Exit 3 means GitHub could not be read: the step is *blocked*, never passed.
3. **Required check.** If *SDLC Artifacts Gate* is not required, offer to add it to the default branch's ruleset (it must have run once before GitHub offers it). Do it only when the owner authorizes that change, then run the script again.
4. **Tracker.** With the github tracker, create the missing labels only when the owner authorizes it ([GitHub tracker](../../../references/trackers/github.md)).
5. **Documents.** Run `check-artifacts.mjs .` and report it.

## 3. Report

| Check | Result | Fix and who can do it |
|---|---|---|

Say *ready* only when every check passed and the setup PR is merged. Otherwise name the first thing to resolve.

**Next:** first setup of a new product: `/sdlc:product proposal`. Joining, or a project with documents: `/sdlc:guide where are we?`.
