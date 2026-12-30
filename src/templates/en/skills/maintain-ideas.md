---
name: maintain-ideas
description: Capture user product ideas and maintain docs/ideas.md status transitions when ideas are proposed, planned, shipped, parked, or dropped.
---

# Ideas Log Skill

`docs/ideas.md` is an inbox for rough product ideas—not a mandatory backlog.

## Rules

- **New ideas**: Add under "Open" with status `Idea`, capturing the user's original intent only. Do not expand into full specs, edit product code, filter, or merge ideas unasked.
- **Planned**: Update status to `Planned` and link `docs/plans/YYYY-MM-DD-<topic>-design.md` for larger designs.
- **Shipped / Parked**: Move ideas merged into the integration branch to "Shipped" with user-visible results. Move finished-but-unshipped work to "Parked" with its branch name. Merging a child task into a feature branch does not count as shipped to the integration branch.
- **Dropped**: Move to "Dropped" with a short reason instead of deleting.
