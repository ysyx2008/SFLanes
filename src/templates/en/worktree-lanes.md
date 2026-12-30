## Worktree Lanes (Multi-Agent Parallel Workflow)

### Branch & Worktree Policy
- Integration branch: `{{INTEGRATION_BRANCH}}`. Run `git worktree list` (or `sfl lanes`) to inspect the main repository and all active worktrees.
- **When to open a new worktree**: When currently on `{{INTEGRATION_BRANCH}}` in the main checkout, default to opening an isolated worktree if any of the following applies (when in doubt, open one):
  - New feature, or expected to modify 3+ files;
  - UI, interaction, or core runtime behavior changes requiring user acceptance before merging;
  - Multi-turn work, or parallel tasks running simultaneously.
- **When NOT to open a new worktree**: Pure docs, minor config tweaks, or one or two obvious surgical fixes can stay in the current checkout. If already inside a task worktree, stay on that worktree and branch for follow-up fixes unless explicitly asked to branch again.
- When opening a worktree, announce the branch name, parent branch, and reason. Keep all file reads/writes and dependencies scoped to the active worktree—never symlink `node_modules` across worktrees.

### Explicit Parent-Branch Tracking (Merge Target)
- Native Git worktrees have no parent-child metadata. Immediately after creating a task branch, record its parent branch (default merge target) in local Git config:
  ```bash
  git config --local branch.<child-branch>.{{PARENT_CONFIG_KEY}} <parent-branch>
  ```
- Standard tasks branched from `{{INTEGRATION_BRANCH}}` record `{{INTEGRATION_BRANCH}}` as parent; sub-tasks explicitly split from a feature branch record that feature branch as parent.
- **Layered resolution (single-machine & team-safe)**: Before resuming, switching machines, or merging a teammate's branch, resolve the parent branch in order:
  1. Read local `git config --local branch.<child-branch>.{{PARENT_CONFIG_KEY}}` first;
  2. If missing locally and the branch has an open PR, read the PR's `base` branch (e.g. `gh pr view <branch> --json baseRefName -q .baseRefName`) and cache it back into local Git config;
  3. If still missing or the recorded branch no longer exists, ask the user and record their answer—**never guess from directory names or commit graphs, and never silently fall back to `{{INTEGRATION_BRANCH}}`**.
- Keep a parent branch and its worktree alive as long as unfinished child tasks exist under it.

### Sync, Deliver, Merge & Cleanup
When the user says "merge", authorization applies strictly to merging the current branch into its **direct parent branch** (one level at a time).

1. **Sync with target**: Rebase ordinary task branches onto the latest parent branch; use `git merge` for parent branches that already contain merged children or still have active child tasks. Resolve mechanical conflicts automatically; stop and ask on intent conflicts. Re-run affected checks after syncing.
2. **Deliver for acceptance**: Keep the worktree intact and unmerged; provide clear verification steps and commands (`sfl lanes` shows all active lanes{{REVIEW_HINT_EN}}).
3. **Merge only after explicit approval**: Locate the target branch's worktree (or create a dedicated one—never switch a checkout someone else is using), verify it is on the target branch, and run `git merge --no-ff` (preserve branch history). Write the merge title as `Merge <branch>: <summary>` with 1–2 sentences describing user-visible changes.
4. **Cleanup**: Once no unfinished child tasks or uncommitted changes remain, switch the session back to the target worktree before removing the worktree and deleting the merged branch. For parked work, remove the worktree but keep the branch.
