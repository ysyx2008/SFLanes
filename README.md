# SFLanes

**Multi-Agent Parallel Collaboration Protocol & Lightweight CLI** — born in [SailFish](https://github.com/ysyx2008/SailFish).

[English](README.md) | [简体中文](README.zh-CN.md)

SFLanes turns real-world multi-agent engineering lessons into a modular, zero-dependency protocol + CLI: isolated Git worktree lanes, explicit parent-branch merge chains, unified task status boards, SPEC-driven contracts, and safe non-destructive initialization across every major AI coding tool.

## Why SFLanes?

Most public `AGENTS.md` / `.cursorrules` files are static style guides. SFLanes focuses on the **engineering workflow** where parallel AI agents actually break things:

- **Single Source of Truth, Zero Drift**: `AGENTS.md` is the only authoritative protocol file; editor entries (`CLAUDE.md`, `.cursor/rules/sflanes.mdc`, `.github/copilot-instructions.md`, etc.) are 3-line thin pointers.
- **Worktree Lanes with Explicit Parent Branches**: Native `git worktree` has no parent-child metadata. SFLanes records `branch.<child>.sflanes-parent` in local Git config—and falls back to the remote PR's `base` branch (auto-cached locally) when switching machines or picking up a teammate's branch—so agents never guess merge targets.
- **AI-Native Overwrite Protection**: Missing or empty files are written directly; existing non-empty files are **never overwritten or polluted with comment markers**. Incoming templates are staged in `.agents/.sflanes-pending/` so your AI can semantically merge them with your existing rules.
- **Zero Runtime Lock-In**: No dependencies added to your project—works identically for Python, Go, Rust, Node, or Electron repositories. Pure files (no Windows symlink headaches).

## Quick Start

```bash
# Run directly with npx (zero install)
npx sailfish-lanes init

# Or install globally for the 3-letter `sfl` command
npm install -g sailfish-lanes
sfl init
```

### Non-Interactive / Agent-Friendly Usage

```bash
npx sailfish-lanes init --yes --lang en --branch main \
  --modules worktree-lanes,batch-tags,spec-driven,ideas-log,review-gate \
  --editors cursor,claude,codex,copilot \
  --json
```

## Core Commands (Only 4)

| Command | Purpose |
|---|---|
| `sfl init` | Assemble `AGENTS.md`, thin editor pointers, and on-demand skills in 30 seconds. Confirms with humans on existing files; non-blocking for AI agents. |
| `sfl lanes` | Bird's-eye status board of all active Git worktrees: branch, recorded parent branch, status note, ahead/behind counts, uncommitted changes, and path. Run `sfl lanes open <name>` to launch your review command. |
| `sfl doctor` | Verify protocol health: config, entry files, remaining `.agents/.sflanes-pending/` merges, and dangling parent-branch records. |
| `sfl upgrade` | Refresh templates safely—never overwrites customized files; stages diffs in `.agents/.sflanes-pending/` for semantic merge. |

## Modular Protocol

Enable only what your project needs during `sfl init`:

- **Core** *(always included)*: Single-source `AGENTS.md`, clear human/AI division of labor, minimal blast radius, commit cadence, and unified task status line.
- **`worktree-lanes`**: Isolated Git worktree rules, explicit parent-branch tracking, one-level-at-a-time `--no-ff` merges, and safe cleanup.
- **`batch-tags`**: Annotated start/end merge range tags (`batch-start/<name>` & `batch-end/<name>`, or `--tag-style emoji` for `🟡start/` & `🟢end/`).
- **`spec-driven`**: Plain-language module `SPEC.md` contracts (Design Goals > Behavior Contract, zero internal code dumps) + dated `docs/plans/` with `done-` archiving.
- **`ideas-log`**: Non-mandatory `docs/ideas.md` product inbox with automatic pre-commit reconciliation skill.
- **`review-gate`**: Structured pre-delivery independent review checklist and honest fallback when review tools are unavailable.

## Editor Compatibility Matrix

| Tool / Editor | Protocol Entry | Skills Loading | Notes |
|---|---|---|---|
| **Cursor / Grok Build** | `AGENTS.md` + `.cursor/rules/sflanes.mdc` | `.agents/skills/` & `.claude/skills/` | Supports optional chat-title status prefixes |
| **Claude Code** | `CLAUDE.md` (thin pointer) | `.claude/skills/<name>/SKILL.md` | Pure files (Windows-safe, no symlinks) |
| **OpenAI Codex CLI / OpenCode** | Native `AGENTS.md` | `.agents/skills/<name>/SKILL.md` | Ideal for terminal multi-worktree lanes |
| **GitHub Copilot (VS Code)** | `AGENTS.md` + `.github/copilot-instructions.md` | On-demand via `.agents/skills/` | Full workflow via status line + `sfl lanes` |
| **Windsurf / Gemini CLI** | `AGENTS.md` + optional `.windsurf/rules/` / `GEMINI.md` | On-demand via `.agents/skills/` | Full workflow via status line + `sfl lanes` |

## License

MIT
