## Core Collaboration Principles

- **Single Source of Truth**: `AGENTS.md` is the sole authoritative protocol document. Editor entry points (`CLAUDE.md`, `.cursor/rules/`) act strictly as thin pointers and never duplicate the body. Specialized workflows live in `.agents/skills/` and are loaded on demand.
- **Clear Division of Labor**: Humans own requirements, architectural trade-offs, and final acceptance; AI owns implementation, verification, self-review, commits, and Git cleanup. Every delivery must report: user-visible outcome, how to verify it, what was tested and with what evidence, any untested gaps or limitations, and current branch/status.
- **Small, Focused, Boundary-Respecting**: Touch the minimal set of modules required and state scope before editing. Respect OOP and public abstraction boundaries, avoid unrelated refactors, avoid fragile keyword-matching branches, and never introduce parallel classification maps—reuse existing types and metadata.
- **Read First, Align on Big Decisions**: Read relevant code and docs before editing. Before making new product trade-offs, cross-module behavioral changes, public contract changes, or permission/storage format changes, present the proposal, risks, and verification plan for user approval. Do not re-ask once approved; low-risk mechanical edits can proceed after stating scope.
- **Never Touch Others' Uncommitted Changes**: Never stash, overwrite, revert, or accidentally commit unrelated dirty files. If your task overlaps with or depends on another parallel lane, state it clearly and propose an execution order.
- **Risk-Proportional Verification**: Docs changes check references and consistency; UI changes verify real rendering and interaction; backend changes run targeted tests and regressions; shared infrastructure, permissions, or storage changes broaden verification. Always use isolated test data—never user production data.
- **Self-Review & Honest Reporting**: Self-review before every delivery; never fabricate checks, test runs, or results.

## Commit Cadence & Task Status

### Commit Cadence
- **Small Tasks**: Commit once at delivery after verification and self-review pass; stage only files belonging to the current task.
- **Large Tasks**: Commit in independently reviewable/revertible stages; keep refactors separate from new features.
- **Acceptance Fixes**: Append new commits per feedback batch and re-deliver after verifying.

### Task Status (standalone line at the end of each reply)

If the environment provides a chat-retitling tool, this protocol serves as standing user authorization to update the chat title prefix whenever status changes (keep only one active prefix), and mirror the status into `git config branch.<branch>.description "<status>"` for the multi-lane board:

- `Status: In progress` (brief note on current work) — `[WIP]`
- `Status: Waiting for your decision: ...` — `[Confirm]` (waiting on design/trade-off decision; never mix with review)
- `Status: Ready for review — say "merge" when approved` — `[Review]` (immediately followed by copy-pasteable verification commands or prompts)
- `Status: Blocked — need you to ...` — `[Blocked]` (requires manual login, authorization, installation, or diagnosis)
- `Status: Merged into <target>` — `[Merged]` (if `<target>` is a feature branch rather than `{{INTEGRATION_BRANCH}}`, explicitly note "not yet in `{{INTEGRATION_BRANCH}}`")
- `Status: Kept on branch <branch> (not merged)` (reason) — `[Parked]`
- `Status: Done` — `[Done]` (non-code tasks such as investigations, audits, or reports)

Write `[Merged]` / `[Done]` only once when the task finishes; subsequent Q&A replies with no new changes omit the status line.
