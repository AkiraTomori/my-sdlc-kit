---
name: handoff
description: Save the current work thread as .sdlc/HANDOFF.md in the worktree (ignored by git) so a fresh session can resume it: the open workflow step, branch and revision, verified outcomes with their evidence, open decisions and one next action; use only when the owner asks for a handoff.
argument-hint: "[what the next session will focus on]"
disable-model-invocation: true
---

# Handoff

**Invocation scope:** $ARGUMENTS. Treat it as what the next session will focus on and tailor the document to it. If absent, cover the work in progress.

Write a point-in-time snapshot that lets a fresh session continue without rereading this conversation. It is not a specification, an approval or evidence: approvals live in status lines, outcomes in evidence records and PRs. Writing it commits, pushes and approves nothing, and transfers no authority.

## 1. Where it goes

`.sdlc/HANDOFF.md` at the root of the current worktree: it survives a reboot, stays with the branch's worktree, and is private to this machine. Before writing, prove it will not be committed:

1. `git ls-files -- .sdlc/HANDOFF.md` prints nothing (not tracked).
2. `git check-ignore -q -- .sdlc/HANDOFF.md` exits 0 (ignored). Exit 1 means not ignored: stop and ask the owner to add `/.sdlc/` to `.gitignore` (the sdlc-kit setup does), or to name another private location.

If a handoff already exists, read it first. Replace it only when it belongs to this work thread; otherwise ask before overwriting another thread's handoff.

## 2. Contents

Use the [template](assets/handoff-template.md):

1. **Step state:** the open workflow step (`/sdlc:<phase> [<ID>] <step>`), *open* or *ended* (ended only if the human sent `END`), and where it stopped (before the gate, at the gate awaiting approval, approved with writes pending).
2. **Working context:** worktree, branch, last checked revision, PR link, local uncommitted changes that must be preserved.
3. **Verified outcomes and evidence:** what actually ran and passed, failed or is pending, each with its evidence (SHA, run link, record path). Separate verified results from what is unverified.
4. **Decisions:** what the owner confirmed and what is still open (`OD-` IDs). Never present a proposal as approved.
5. **Traps:** dead ends already tried, constraints the next session must respect.
6. **Next action:** exactly one: resume the open step with `DURING` after rechecking its state, or the next `/sdlc:<skill> <scope>` command for the human to invoke.

Keep it short enough to read in a minute. Redact secrets, credentials and personal data. Read the file back after writing and give the owner its path.

## 3. Resuming from it

The next session reads `.sdlc/HANDOFF.md`, then verifies every claim against the repository (branch, HEAD, status lines, evidence records, PR state) before acting. An open step resumes with `DURING` ([Workflow Control §8](../../references/workflow-control.md#8-sessions-markers-and-handoff)); anything else waits for the human to invoke it.

<!-- Adapted from mattpocock/skills `handoff` (MIT, see LICENSE.mattpocock). -->
