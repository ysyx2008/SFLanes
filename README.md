# Lane-Driven Development (LDD)

**Open collaboration protocol & lightweight CLI (`lane-driven`)** for running multiple AI coding agents in parallel with order — distilled from real-world engineering on [SailFish](https://github.com/ysyx2008/SailFish).

[English](README.md) | [简体中文](README.zh-CN.md)

> **What is Lane-Driven Development?**
> Parallel multi-agent coding works best like lanes in a swimming pool—**isolated lanes** (each agent runs in its own Git worktree so edits never collide), **poolside visibility** (you shift from writing every line to coaching from one status board with explicit parent-branch targets), **contract guardrails** (SPEC-driven development and architectural boundaries keep large codebases from decaying), and **gated merges** (nothing merges until you verify and say "merge", with batch start/end tags for clean history and easy rollbacks).
>
> Deep-dive essay: [Lane-Driven Development: From SDD to LDD](docs/lane-driven-development.md)

<p align="center">
  <img src="https://raw.githubusercontent.com/ysyx2008/lane-driven-development/main/docs/assets/poolside-lanes-en.svg" width="400" alt="Poolside view of Lane-Driven Development: parallel agent lanes with explicit status prefixes and isolated Git worktree indicators" />
  <br />
  <sub><em>Poolside view in your IDE: parallel agent lanes with explicit status prefixes (<code>[In Progress]</code> / <code>[Confirm]</code> / <code>[Review]</code> / <code>[Merged]</code> / <code>[Done]</code>) and isolated Git worktree indicators.</em></sub>
</p>

---

## The Problem It Solves

As soon as you run 2–4 AI coding sessions in parallel on the same repository, five things break quickly:
1. **Agents step on each other's files**: Shared working trees mix uncommitted edits together, making commits risky and rollbacks painful.
2. **You lose track of which chat is where**: Half an hour in, you can't tell which agent is waiting on a design decision, which is ready to review, and which is stuck.
3. **Accidental or misdirected merges**: Sub-tasks get merged straight into `main` before review, or agents guess the wrong target branch after switching machines.
4. **Docs rot and drift**: Design docs go stale and mislead future agents; `AGENTS.md`, `CLAUDE.md`, and `.cursor/rules/` diverge over time.
5. **Tool lock-in**: Switching between AI IDEs or CLI agents breaks your collaboration habits.

**`lane-driven` packages this human-agent collaboration workflow into a modular protocol plus a zero-dependency CLI board.**

---

## How to Use It Day to Day (A Complete Real Workflow)

Once initialized, you don't need to memorize a complex CLI—**your agents follow the protocol automatically, while you focus on direction, trade-offs, and final acceptance.**

### Step 1: Set Up in 30 Seconds

```bash
# Run directly with npx (zero install, zero dependencies added to your repo)
npx lane-driven init

# Or install globally for the short `lane` command
npm install -g lane-driven
lane init
```

- **Fresh repo**: Cleanly writes `AGENTS.md`, thin editor pointers, and on-demand skills—ready immediately.
- **Existing repo (already has `AGENTS.md` or `CLAUDE.md`)**: `lane-driven` **never overwrites** your files. It stages incoming templates in `.agents/.sflanes-pending/` and prints a ready-to-paste prompt for your AI to semantically merge both rule sets, then remove the staging folder.

> **Tip**: Right after `init`, ask your AI: *"Read `AGENTS.md` and fill in the Project Overview section with our real summary and build/test commands."* Every future agent session will run the right checks automatically.

### Step 2: Run Multiple Agents in Parallel

Open multiple chats and assign tasks as you normally would. Under the LDD protocol, each agent automatically:
- **Isolates risky work**: Surgical 1–2 file fixes or pure docs stay in place; new features, 3+ file edits, or reviewable behavior changes get their own isolated `git worktree` and branch—never touching another session's uncommitted files.
- **Records the exact merge target**: Immediately saves the branch's parent branch (whether branched from `main`/`develop` or split as a sub-task from a larger feature branch).
- **Aligns before big decisions**: Stops and presents options/risks before changing public contracts, permissions, or storage formats; executes low-risk mechanical work without nagging.

### Step 3: Track Every Lane at a Glance

You never have to dig through 5 chat tabs to see what needs your attention:

1. **Unified status lines & chat prefixes**: Every agent clearly marks whether it is `[WIP]`, `[Confirm]` (waiting on your decision), `[Review]` (ready for acceptance), or `[Blocked]`.
2. **One-second global board (`lane ls`)**: Run `lane ls` to see every active worktree's branch, parent branch, status note, ahead/behind counts, uncommitted changes, and directory:

```text
■ feat/user-profile
  Status: Ready for review — say "merge" when approved
  Parent: develop
  3 commit(s) ahead of develop
  Last commit: 12m ago, feat(profile): add avatar cropper
  Path: /Users/you/.worktrees/user-profile
```

If you configure a `reviewCommand` (e.g. `npm run dev`), `lane open profile` launches it directly inside that worktree.

### Step 4: Verify & Ship with One Word — "merge"

- On delivery, the agent reports **what changed for users, how to verify it, what was tested, and any gaps**—while leaving the worktree unmerged.
- Need tweaks? Reply in the same chat; the agent appends commits in the same worktree and re-delivers.
- Happy with it? Just say **"merge"**.
- The agent handles the entire wrap-up: syncs with the latest parent branch (auto-resolving mechanical conflicts, pausing on intent conflicts) → re-runs affected checks → merges into the **direct parent branch** via `git merge --no-ff` (one level at a time) → optionally applies start/end batch tags → cleans up the worktree and branch → reconciles the ideas log.

### What About Sudden Product Ideas Mid-Task?

When an unrelated idea pops up mid-session, just tell your agent *"log this idea."* It appends your raw intent to `docs/ideas.md` **without derailing current work or editing product code**. Later, when any session ships that feature, the agent automatically moves the matching entry to "Shipped" in the same commit.

---

## Why This Workflow Is Best Practice

Every rule in LDD exists to prevent a specific, expensive failure mode in multi-agent engineering:

### 1. Isolated Worktrees + Explicit Parent Branches (Instead of Shared Checkouts or Guessing)
- **The pitfall**: Multiple agents in one directory corrupt each other's dirty files; meanwhile, native `git worktree` stores no parent-child metadata, causing agents to mis-merge sub-tasks directly into `main`.
- **Why LDD works better**: Each lane gets its own worktree, and its parent branch is stored in local `git config --local` (zero repo clutter, zero merge conflicts on a shared metadata file). When switching machines or picking up a teammate's branch, `lane-driven` automatically falls back to the remote PR's `base` branch and caches it locally—and if neither exists, asks the human instead of guessing.

### 2. Clear Division of Labor: Humans Own Direction & Acceptance, AI Owns Implementation & Git Cleanup
- **The pitfall**: Either you spend all day babysitting branches, rebases, and worktree cleanup, or you let agents auto-merge unverified work.
- **Why LDD works better**: Separating `[Confirm]` (design alignment) from `[Review]` (acceptance) keeps you strictly on high-leverage decisions, while delegating all verification, merging, tagging, and cleanup to the agent after explicit approval.

### 3. `--no-ff` Merges + Optional Batch Tags (Instead of Lossy Squashes)
- **The pitfall**: Squashed or tangled linear histories make it hard to see what shipped together or cleanly revert a multi-commit feature.
- **Why LDD works better**: `--no-ff` keeps `git log --first-parent` readable as a changelog, and optional start/end batch tags (`batch-start/<name>` & `batch-end/<name>`, or `--tag-style emoji` for `🟡start/` & `🟢end/`) let you inspect a whole batch with `git diff <end-tag>^1 <end-tag>` or revert it cleanly with a single `git revert`.

### 4. SDD (SPEC-Driven) + Architectural Guardrails to Stop Entropy in Large Repos
- **The pitfall**: AI erodes large codebases in two ways—**intent drift** (generating class-list/pseudocode docs that rot immediately) and **structural collapse** (leaking `if (name === 'xxx')` into abstract base classes and duplicating parallel Sets/Maps across files through dozens of "reasonable-looking" shortcuts).
- **Why LDD works better**:
  - **Lock intent with SDD**: Module `SPEC.md` files capture human-verifiable **Design Goals** and **External Behavior Contracts**—never internal code dumps. Align Spec-First, pause before deviating, verify SPECs before delivery, and archive completed plans under `docs/plans/` with `done-`.
  - **Lock structure with Architectural Guardrails**: Keep abstract layers metadata/interface-driven (no hardcoded concrete names, no parallel classification maps), push local rules down into subsystem `<module>/AGENTS.md` files with ❌/✅ examples, and enforce critical boundaries with **mechanical guardrail tests** in CI—never relying on AI memory alone.

### 5. Single Source of Truth + AI-Native Overwrite Protection
- **The pitfall**: Duplicating rules across `CLAUDE.md`, `.cursor/rules/`, and `AGENTS.md` guarantees drift; CLI upgraders that overwrite files or inject `<!-- auto-generated -->` markers pollute user docs.
- **Why LDD works better**: Root `AGENTS.md` is the sole protocol body; every other editor gets a 3-line pointer, and specialized workflows load on demand from `.agents/skills/`. Existing non-empty files are never touched by scripts—incoming templates are staged in `.agents/.sflanes-pending/` so your own AI performs clean semantic merging.

---

## Quick Reference

### Commands

| Command | Purpose |
|---|---|
| `lane init` | Interactive (or `--yes` non-interactive) setup for `AGENTS.md`, thin editor pointers, and skills. |
| `lane ls` | Status board of all active Git worktrees (aliases: `lane list`, `lane lanes`). |
| `lane open <name>` | Launch your configured review command inside the matched worktree. |
| `lane doctor` | Health check: config, expected entry files, remaining `.agents/.sflanes-pending/` merges, and dangling parent branches. |
| `lane upgrade` | Safely stage updated templates without overwriting customized files. |

### Non-Interactive / Agent-Friendly Example

```bash
npx lane-driven init --yes --lang en --branch main \
  --modules worktree-lanes,batch-tags,spec-driven,ideas-log,review-gate \
  --editors cursor,claude,codex,copilot \
  --json
```

### Opt-In Modules

Pick only what fits your project (**Core principles** are always included):

| Module | Best For |
|---|---|
| `worktree-lanes` | Running 2+ agents in parallel without file collisions (recommended default) |
| `batch-tags` | Clear start/end merge range markers for easy auditing and clean reverts |
| `spec-driven` | Medium/large repos enforcing SDD (Spec-First, align on drift, periodic audits) |
| `arch-guardrails` | Medium/large repos preventing boundary rot (no hardcoded dispatch, module `AGENTS.md`, CI guardrail tests) |
| `ideas-log` | Capturing mid-task product ideas without derailing work, auto-reconciled on ship |
| `review-gate` | Requiring independent code review (or honest structured self-review) before delivery |

### IDE & Agent Support

The protocol itself uses only standard Markdown and native Git (plain files, no Windows symlink issues) and is stack-agnostic. However, the **full multi-lane "poolside view" experience depends on whether your IDE natively supports parallel sessions and worktrees**:

| Tool / IDE | Verification Status | Protocol Entry | LDD Experience |
|---|---|---|---|
| **Grok Build / Cursor** | **Battle-tested** | `AGENTS.md` + `.cursor/rules/sflanes.mdc` | **Full LDD experience**: native multi-session sidebar, Git worktree isolation, and automatic chat-title status prefixes (`[In Progress]` / `[Confirm]` / `[Review]`). LDD was built and refined here. |
| **Codex (App / CLI) / OpenCode** | **Untested (likely works)** | Native `AGENTS.md` + `.agents/skills/` | Protocol and multi-worktree flow should work in theory (especially in multi-task/worktree setups), though not yet end-to-end tested by the author. Poolside visibility relies on status lines + `lane ls`. |
| **GitHub Copilot (VS Code) / Windsurf / Gemini CLI** | **Untested (protocol compatible)** | `AGENTS.md` + editor thin pointer | Rules and skills load cleanly, while parallel lane orchestration depends on your own multi-window setup + `lane ls`. |
| **Single-thread CLI agents (e.g. default Claude Code)** | **Limited fit for multi-lane** | `CLAUDE.md` (thin pointer) | Without a native multi-session sidebar, single-thread terminal workflows cannot deliver the core poolside parallel experience out of the box (unless you manually juggle multiple terminals/tmux + `lane ls`). Single-lane discipline (SDD, guardrails, parent-branch tracking, gated merges) still applies. |

## License

MIT + NO CLAUDE License (MITNC-1.0) — see [LICENSE](LICENSE) for details.
