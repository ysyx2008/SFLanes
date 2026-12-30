---
name: commit-scoped-changes
description: When committing or staging changes, only include files related to the current task or conversation; never stage or commit unrelated modifications. Follow the commit cadence in AGENTS.md.
---

# Commit Scoped Changes Only

When running `git add` / `git commit`, **only stage and commit files directly related to the current task**. Never sweep unrelated dirty files into the commit.

## Steps

1. **Confirm scope**: State clearly what this delivery batch covers.
2. **Inspect working tree**: Run `git status` and review all modified/untracked files.
3. **Stage selectively**: Use `git add <path>...` for task-relevant files only.
4. **Pre-commit sync**:
   - If SPEC-driven development is enabled and this batch changes product trade-offs or external contracts, ensure the corresponding `SPEC.md` is updated in the same commit.
   - If `docs/ideas.md` is enabled, update matching unfinished items in the same commit.
5. **Note leftovers**: If unrelated dirty files remain in the working tree, briefly remind the user after committing.
