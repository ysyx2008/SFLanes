---
name: commit-scoped-changes
description: When committing or staging changes, only include files related to the current task or conversation; do not stage or commit unrelated modifications. Follow the commit cadence in AGENTS.md.
---

# 只提交当前相关修改

执行 `git add` / `git commit` 时，**只提交与当前任务直接相关的修改**，绝不顺手夹带工作区里其他无关改动。

## 步骤

1. **确认当前任务范围**：明确本轮要交付的目标。
2. **检查工作区**：运行 `git status`，列出所有已修改与未跟踪文件。
3. **只暂存相关文件**：使用 `git add <path>...` 精确暂存本任务文件，跳过无关改动。
4. **提交前核对**：
   - 若启用了 SPEC 驱动且本次改动涉及对外契约或产品取舍，确认对应 `SPEC.md` 已同步更新并纳入本次提交。
   - 若启用了想法本（`docs/ideas.md`），对照未完成条目，对得上的同步更新状态并随代码一并提交。
5. **提醒遗留改动**：如果工作区仍有与本任务无关的未提交文件，提交后简短提醒用户。
