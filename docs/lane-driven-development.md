# Lane-Driven Development: Staying in Control When Multiple AI Agents Code in Parallel

> From SDD to LDD (Lane-Driven Development): The engineering runtime layer for parallel multi-agent development.

[English](lane-driven-development.md) | [简体中文](lane-driven-development.zh-CN.md)

Over the past year, AI coding tools have evolved far faster than our engineering workflows.

**SDD (Spec-Driven Development)** has rightly gained traction because it solves a real problem: defining goals and contracts before letting an agent write code drastically cuts down on misunderstandings and rework. It is genuinely useful, and it remains a cornerstone of how we build.

Yet the moment you start running three to five AI agents in parallel—one fixing a bug, one building a new UI, one refactoring a core service, another updating docs—you quickly discover a gap: **SDD governs *what* to build inside a single track, but it does not govern engineering order across multiple concurrent tracks.** What follows is a strangely familiar meltdown:

**The agents write code at lightning speed, and your brain melts first.**

Multiple sessions edit the same working tree and clobber each other's uncommitted changes. A few branches in, you forget which sub-branch was cut from which feature branch and where it is supposed to merge back. Even when every task has a clean spec, an agent taking a shortcut can still sneak hardcoded keyword branches or parallel classification maps into a shared base layer—and when five parallel streams merge, a healthy codebase begins to rot fast. Worse, reviewing feels like opening a mystery box: it is hard to tell what a batch actually changed or how to revert it cleanly.

While building **SailFish**, a desktop AI secretary app, we hit every single one of those walls. Through trial and iteration, we layered isolation, guardrails, visibility, and gated merges on top of SDD into a workflow that actually scales. We call it **Lane-Driven Development (LDD)**.

---

## What Is Lane-Driven Development?

Picture a swimming pool.

Traditional coding is swimming laps by yourself. Multi-agent coding is dropping five tireless swimmers into the pool at once. **Without lane lines, the faster they swim, the harder they collide.**

Lane-Driven Development shifts your role from **swimming every lap yourself** to **coaching from the poolside**:

- **One agent, one isolated lane**: Each task runs in its own Git worktree so agents never collide or corrupt each other's uncommitted files.
- **Poolside visibility**: One status board tells you at a glance which lane is swimming, which is waiting on your call, and which is ready for review.
- **Clear rules of the pool**: Specs define the finish line; architectural guardrails stop agents from taking structural shortcuts.
- **Gated merges and clean teardown**: Nothing merges until you verify it and say "merge"—with crisp start/end tags and automatic cleanup afterward.

It is an intuitive metaphor, backed by four concrete engineering pillars.

---

## The Four Pillars of Lane-Driven Development

### 1. Stay in Your Lane: Physical Isolation via Git Worktrees

Sharing one working directory across concurrent agents is a recipe for chaos. Juggling `git stash` breaks down the moment you pass two parallel tasks.

In LDD, **any new feature, change touching 3+ files, UI/core behavior change, or multi-turn task automatically gets its own Git worktree lane**. Only pure documentation edits or clear one-line fixes stay in the main working tree.

Each lane has its own directory and branch. Agent A can overhaul the frontend while Agent B runs backend integration tests—their uncommitted files never even see each other.

### 2. Poolside Visibility: Explicit Parent-Branch Chain & Status Board

Git branches have no native parent-child relationship. Cut `feat/auth` from `develop`, then split `feat/auth-oauth` from `feat/auth`, and three days later neither you nor an AI can reliably remember where `feat/auth-oauth` belongs.

LDD solves this with a **three-tier parent-branch resolution chain**:

1. The moment a lane is created, its merge target is recorded in local `git config --local`.
2. If local config is missing (switching machines or picking up a teammate's branch), it queries the remote PR's `base` branch and caches it locally.
3. If neither exists or the target branch is gone, **agents are forbidden from guessing via folder names or commit graphs—they must stop and ask**.

At the same time, every session explicitly reports its state in both chat titles and branch descriptions:

- `[In Progress]` actively working
- `[Needs Decision]` waiting on a design or product call
- `[Ready to Review]` tested, self-reviewed, and waiting with a copy-paste verification command
- `[Blocked]` needs human action (auth, permissions, external setup)

One CLI command from the poolside shows every active lane, its parent target, ahead/behind counts, dirty files, and current state.

<p align="center">
  <img src="./assets/poolside-lanes-en.svg" width="400" alt="Poolside view of parallel agent lanes with status prefixes and isolated Git worktree indicators" />
  <br />
  <sub><em>Poolside view: parallel agent sessions with explicit status prefixes and isolated Git worktree indicators.</em></sub>
</p>

### 3. Dual Anti-Entropy Guardrails: SDD + Architectural Boundaries

Parallelism multiplies output, and it multiplies entropy just as fast. **Unchecked, five agents working in parallel for a week can turn a clean architecture into a swamp no one wants to touch.**

LDD pairs two defenses:

- **Spec-Driven Development (SDD)**: Read the module's `SPEC.md` before editing. For new capabilities or external behavior changes, align on design goals and human-verifiable behavior contracts first—never pad specs with internal class names. If implementation must deviate from the spec, pause and align before proceeding.
- **Architectural Guardrails**:
  - Never add brittle keyword-matching dispatch inside base abstractions.
  - Never spin up parallel classification maps—reuse existing types and concepts.
  - Give complex subsystems their own local `AGENTS.md` to declare module boundaries instead of bloating the root file.
  - Don't rely on prompts alone for critical invariants: enforce them mechanically in tests and CI.

### 4. Gated Merges: Human Sign-Off & Batch Tags

Responsibilities inside a lane are cleanly divided:

- **Agents handle**: reading docs, writing code, running tests, self/independent reviews, scoping commits, rebasing onto the parent branch, merging, and tearing down the worktree.
- **Humans handle**: setting requirements, making architectural trade-offs, verifying the result, and giving the word to merge.

No agent merges without explicit approval. When approved, the lane merges with `git merge --no-ff` to preserve batch history and applies a pair of annotated tags: `start/<name>` on the first new commit of the batch and `end/<name>` on the merge commit.

That makes `git log --first-parent` read like a release changelog, lets `git diff <end-tag>^1 <end-tag>` inspect the exact batch diff, and makes `git revert` trivial if anything regresses. Once merged, the worktree and branch are cleaned up automatically.

---

## What a Normal Day Looks Like

Put the four pillars together, and a typical workday looks like this:

1. **Dispatch lanes**: You hand three tasks to three agents. Each reads the protocol, spins up its own worktree lane, records its parent branch, flips its status to `[In Progress]`, and starts working.
2. **Check the board**: Back from grabbing coffee, you run the board. Lane A is `[Needs Decision]` (an API trade-off needs your call), Lane B is `[Ready to Review]`, and Lane C is still `[In Progress]`.
3. **Unblock and verify**: You answer Lane A so it keeps swimming, then run the verification command Lane B prepared and check the result yourself.
4. **Say "merge"**: Lane B looks great. You reply with one word: `merge`. The agent rebases onto the latest parent branch, re-runs checks, merges with batch tags, and cleans up the worktree.

You didn't hand-write boilerplate or juggle ten terminal tabs, yet architecture, pace, and quality stayed firmly in your hands.

---

## Open-Sourcing the Workflow: `lane-driven`

To make Lane-Driven Development effortless to adopt in any repository, we decoupled the protocol and tooling from SailFish and open-sourced a zero-dependency CLI: **`lane-driven`**.

Two design choices reflect how real repositories work:

1. **AI-native overwrite protection**: Instead of clobbering your existing `AGENTS.md` or injecting ugly comment blocks, `lane-driven` writes directly only when a file is missing or empty. If you already have docs, it stages incoming templates into `.agents/.sflanes-pending/` and prints a prompt so **your own AI can perform a semantic merge** without losing your existing team conventions.
2. **One protocol, thin pointers across tools**: Root `AGENTS.md` is the single source of truth, with optional thin pointers for different editors and CLI agents. The full multi-lane poolside workflow is battle-tested in **Grok Build / Cursor**; see the README for current tool support and caveats for single-thread CLI agents.

### Try It in Three Commands

Supports English and Chinese (`en` / `zh`) with opt-in modules. Install once globally to get the short `lane` command:

```bash
npm i -g lane-driven

# 1. Initialize the collaboration protocol (choose language, modules, and editors)
lane init

# 2. View the live poolside board across all active worktree lanes
lane ls

# 3. Check repo config, parent-branch chains, and pending merges
lane doctor
```

Want to try it without installing globally? Run `npx lane-driven init`.

- **GitHub**: https://github.com/ysyx2008/lane-driven-development
- **npm**: https://www.npmjs.com/package/lane-driven

---

## Closing Thought

In the AI era, typing speed is no longer the bottleneck. **Concurrent engineering order, architectural discipline, and review throughput** are the new dividing line.

Instead of letting five agents splash into each other in a single working tree, take one minute to draw the lanes and set the contracts.

**Draw the lanes cleanly, and your agents can finally swim at full speed—while you stand poolside and run the show.**

Give the repo a Star on GitHub, or run `lane init` in your next project to try Lane-Driven Development for yourself!
