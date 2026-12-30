## Batch Tags (Merge Range Markers)

- After each `--no-ff` merge, create a pair of annotated tags (`git tag -a`) marking the exact start and end of the merged batch:
  - First commit of the batch: `{{START_TAG_PREFIX}}<name>` (message: `Batch start: <name>`)
  - Merge commit itself: `{{END_TAG_PREFIX}}<name>` (message: `Batch end: <name>`)
- Derive `<name>` from the branch name without prefixes like `feat/`, `fix/`, or `codex/`; append a date or counter on collision and never overwrite existing tags by default.
- Locate the earliest commit in the batch strictly by first-parent topological order (never by timestamp):
  ```bash
  git rev-list --reverse --topo-order --first-parent <merge-commit>^1..<merge-commit>^2 | head -n 1
  ```
  Skip tagging if no new commits were introduced.
- To inspect the complete diff of a merged batch, run `git diff <end-tag>^1 <end-tag>` (never diff `<start-tag>..<end-tag>`, which omits the first commit itself).
- Do not push tags separately; enable `git config push.followTags true` so annotated tags travel with normal branch pushes.
