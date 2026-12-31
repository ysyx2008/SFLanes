# 泳道式编程 (Lane-Driven Development)

**多 Agent 并行开发的开源协作协议与轻量 CLI（`lane-driven`）** —— 让一个人顺畅指挥多路 AI 并行开发，沉淀自 [SailFish（旗鱼）](https://github.com/ysyx2008/SailFish) 的真实工程实践。

[English](README.md) | [简体中文](README.zh-CN.md)

> **什么是「泳道式编程（Lane-Driven Development）」？**
> 多路 AI 并行开发最像泳池里的多条泳道——**分道不串道**（每个 Agent 独占一条隔离的 Git worktree 泳道全速推进，绝不互相踩文件）、**池边看全局**（人从“亲自下水写每行代码”转变为“站在池边当总教练”，通过统一看板一眼掌握每条泳道的状态与归属）、**契约防乱游**（SPEC 驱动 + 架构护栏守住大型项目边界）、**验完再收网**（人工验收说「合」才合并，打起止标签可追溯可回滚）。
>
> 深度理念文章：[泳道式编程：从 SDD 到 LDD](docs/lane-driven-development.zh-CN.md)

<p align="center">
  <img src="https://raw.githubusercontent.com/ysyx2008/lane-driven-development/main/docs/assets/poolside-lanes-zh.svg" width="400" alt="泳道式编程池边视野示意：左侧一排并行 AI 泳道，自带状态前缀与独立 Git worktree 标记" />
  <br />
  <sub><em>IDE 中的池边视野：多路 AI 在独立 Git worktree 中并行推进，每条泳道的状态（<code>【进行中】</code> / <code>【待确认】</code> / <code>【待验】</code> / <code>【已合入】</code> / <code>【完成】</code>）一目了然。</em></sub>
</p>

---

## 它解决什么痛点？

当你同时开着 2–4 个 Cursor / Claude Code / Codex 对话一起写代码时，很快会撞上这 5 件事：
1. **互相踩文件**：几个 AI 在同一个目录改代码，未提交的改动搅成一团，谁也不敢提交、谁也回滚不了。
2. **忘了哪一路走到哪了**：聊了半小时，分不清哪个窗口在等你拍板、哪个已经做完等你验收、哪个卡住了。
3. **AI 擅自合代码或合错分支**：子任务没验完就被合进 `main`，或者换台电脑/接手队友分支后 AI 瞎猜合入目标。
4. **文档越写越废**：设计方案写完就过期，AI 照着过时文档瞎改；`CLAUDE.md`、`.cursor/rules/`、`AGENTS.md` 各写一份，越维护越分裂。
5. **换个工具就失灵**：上午用 Cursor、下午用 Claude Code、晚上在终端跑 Codex，协作习惯完全接不上。

**`lane-driven` 把这套跑通了的“多路并行人机协作习惯”打包成了开箱即用的规范 + 极简看板工具。**

---

## 日常怎么用？（一个完整的真实工作流）

初始化完后，你不需要背复杂命令——**90% 的流程由 AI 自动遵守，你只需要像带队友一样提需求、拍板和验收。**

### 第 1 步：30 秒装进项目

```bash
# 直接运行（零安装，不会往你的项目加任何依赖）
npx lane-driven init --lang zh

# 或者全局安装，获得短命令 `lane`
npm install -g lane-driven
lane init --lang zh
```

- **新项目 / 空目录**：直接生成干净的 `AGENTS.md` 与编辑器入口，立刻生效。
- **老项目（已经有 `AGENTS.md` 或 `CLAUDE.md`）**：`lane-driven` **绝不覆盖**你的原文件，而是把新模板放到 `.agents/.sflanes-pending/` 并给出一段现成提示词——直接发给你的 AI，它会把你原来的项目规范和泳道式编程协议自然融合成一份，合并完删掉临时目录即可。

> **小技巧**：初始化完成后，顺手对你的 AI 说一句：“读一下 `AGENTS.md`，帮我把「项目定位」里的项目简介和常用构建/测试命令补全。” 这样 AI 以后每次开工都会自动跑对命令。

### 第 2 步：同时派多路 AI 并行干活

正常开多个对话窗口布置任务即可。按泳道式编程协议，每个 AI 会自动做到：
- **先判断要不要隔离**：小修小补或纯文档直接改；新功能、改 3 个以上文件或需要验收的改动，AI 会自动新开一棵独立的 `git worktree` 和分支，绝不碰其他窗口未提交的文件。
- **记死合入目标（父分支）**：建完分支立刻记下“它从哪个分支切出来的、以后该合回哪里”（既支持从 `main`/`develop` 切，也支持从大功能分支再拆子任务）。
- **大事先对齐，小事不啰嗦**：涉及产品取舍、数据结构或跨模块契约时，先停下来给方案等你确认；确认后再动手。

### 第 3 步：随时一眼扫视全局进度

并行跑 4–5 路任务时，你完全不用逐个翻聊天记录：

1. **看回复末尾与聊天标题**：每个 AI 在状态变化时会自动标清自己是 `【进行中】`、`【待确认】`（等你拍板方案）、`【待验】`（做完了等你验）还是 `【卡住】`。
2. **终端敲一句 `lane ls`**：1 秒打印所有活跃工作树的全局看板——每条分支的父分支是谁、当前状态、领先/落后父分支多少提交、有几处未提交改动、目录在哪，一目了然：

```text
■ feat/user-profile
  状态：等你验，验过说「合」
  父分支：develop
  领先 develop 3 个提交
  最近提交：12 分钟前，feat(profile): 支持自定义头像裁剪
  目录：/Users/you/.worktrees/user-profile
```

如果你配置了验收启动命令（如 `npm run dev`），直接敲 `lane open profile` 就能在那棵工作树里一键拉起预览。

### 第 4 步：验收、一句「合」收尾

- AI 交付时会主动告诉你：**改出了什么效果、怎么验收、测了什么、还有哪些没测到**，并保持工作树独立、绝不擅自合入。
- 验收不通过？留在同一个对话里继续提意见，AI 原地追加提交再交付。
- 验收满意了？你只需要回一个字：**「合」**。
- AI 会自动完成全套收尾：先同步最新父分支（有冲突时机械冲突自己解、意图冲突停下来问你）→ 重跑受影响测试 → 用 `--no-ff` 合入**直接父分支**（一次只合一级）→ 按需打上本批头尾标签 → 清理工作树与分支 → 同步更新想法本。

### 平时冒出灵光一闪怎么办？

开发到一半突然想到一个新点子，又不想打断当前任务？直接对 AI 说“记一下这个想法”。AI 只会原样记进 `docs/ideas.md`，**不会擅自开始写代码**；以后哪次对话把相关功能做完并合入主线时，AI 提交前会自动对照想法本把那条挪到「已完成」。

---

## 为什么这样用是最佳实践？

泳道式编程里的每一条规则都不是拍脑袋定的，而是为了堵住多 Agent 协作里最贵的 5 类坑：

### 1. 用 Worktree 隔离 + 显式父分支，而不是单目录多分支或靠猜
- **常见坑**：多个 AI 共用一个目录会互相覆盖未提交代码；单靠 `git worktree` 又没有“父分支”概念，子任务很容易被 AI 误合进 `main`。
- **最佳实践**：每路独立任务独占一棵 worktree，建分支立刻把父分支写进本机 `git config --local`（零仓库污染、不会像提交配置文件那样天天冲突）。换电脑或接手队友分支时，自动兜底查远端 PR 的 `base` 分支并缓存回本机；两处都没有就停下来问人，**绝不瞎猜**。

### 2. 人管“方向与验收”，AI 管“实现与 Git 收尾”
- **常见坑**：人陷入帮 AI 审每一行细节、手动切分支/解冲突/删工作树的体力活；或者完全放手让 AI 自己做完自己合，结果悄悄埋雷。
- **最佳实践**：把“待确认（对齐方案）”和“待验（交付成果）”严格拆开。方案阶段把风险说透，交付阶段只由用户说「合」才合入，合入和清理这类机械活全部交给 AI。

### 3. 用 `--no-ff` 保留批次边界，而不是一股脑 Squash
- **常见坑**：所有改动压缩成一坨或线性混在一起，上线后发现某批功能有问题，根本剥不出来。
- **最佳实践**：合入时用 `git merge --no-ff` 保留清晰的分叉节点，可选配头尾批次标签（`batch-start/<name>` & `batch-end/<name>`，也支持 `🟡开始/`、`🟢结束/` 视觉标签）。查看整批改动只需 `git diff <结束标签>^1 <结束标签>`，出问题一条 `git revert` 干净撤回。

### 4. SDD（SPEC 驱动）+ 架构护栏双保险，防大型项目越改越乱
- **常见坑**：AI 改大型项目最怕两种腐化——一是**需求跑偏**（写一堆类名/伪代码文档，改两次就废）；二是**架构塌陷**（在抽象基类里随手加 `if (name === 'xxx')`、到处复制平行 Set/Map，每次“看起来合理的小妥协”一点点把抽象边界蛀空）。
- **最佳实践**：
  - **纵向用 SDD 锁需求**：模块 `SPEC.md` 只写人类可验收的**设计目标**与**对外行为契约**，不抄内部源码；先对齐 SPEC 再动手，实现偏离先停下来对齐，多轮修改交付前固定核对 SPEC；历史方案放 `docs/plans/` 完成后加 `done-` 归档。
  - **横向用架构护栏锁边界**：抽象层只读接口/元数据决策，禁止硬编码具体子类名和平行分类映射；复杂子系统下沉独立的模块级 `AGENTS.md`（写清规则、历史教训和 ❌/✅ 正反例），再补一条**自动化机械护栏测试**（CI 扫描源码拦截违规，靠测试而不是靠 AI 自觉）。

### 5. 单点正文 + AI 原生防覆盖，而不是多份拷贝 + 脚本硬拼
- **常见坑**：`CLAUDE.md`、`.cursor/rules/`、`AGENTS.md` 各改各的，很快规则打架；脚手架升级规范时直接覆盖或往用户文档里塞一堆难看的 `<!-- auto-generated -->` 注释块。
- **最佳实践**：根目录 `AGENTS.md` 是唯一正文，其他编辑器只放 3 行薄指针；专项流程放 `.agents/skills/` 按需加载，不撑爆上下文。遇到已有文件绝不硬改，把新模板放进 `.agents/.sflanes-pending/` 交给用户自己的 AI 做**语义级合并**。

---

## 参考速查

### 核心命令

| 命令 | 作用 |
|---|---|
| `lane init` | 交互式（或 `--yes` 非交互）初始化协议、多编辑器薄入口与技能。 |
| `lane ls` | 查看所有活跃工作树泳道状态（别名：`lane list` / `lane lanes`）。 |
| `lane open <名字>` | 在匹配的工作树里一键启动验收命令。 |
| `lane doctor` | 体检：检查配置、入口文件完整性、未合并的 `.agents/.sflanes-pending/` 及悬空父分支。 |
| `lane upgrade` | 安全获取新版模板（绝不覆盖已定制文件，差异放入 `.agents/.sflanes-pending/`）。 |

### 非交互 / AI 直接调用示例

```bash
npx lane-driven init --yes --lang zh --branch develop \
  --modules worktree-lanes,batch-tags,spec-driven,ideas-log,review-gate \
  --editors cursor,claude,codex,copilot \
  --tag-style emoji \
  --json
```

### 按需勾选的协议模块

不必一上来背全套，初始化时按项目体量选择（**Core 核心原则**始终包含）：

| 模块 | 适合什么时候开 |
|---|---|
| `worktree-lanes` | 需要同时开 2 路以上 AI 并行开发（推荐默认开） |
| `batch-tags` | 希望每次合入都有清晰头尾标签，方便复盘和整批回滚 |
| `spec-driven` | 中大型项目，用 SDD（Spec-First + 偏离先对齐 + 审计纯化）锁住模块设计目标与行为契约 |
| `arch-guardrails` | 中大型项目，用反硬编码/反平行映射 + 模块级 `AGENTS.md` + 机械护栏测试防止抽象边界腐化 |
| `ideas-log` | 开发中常冒出新点子，希望集中收容并在实现后自动闭环 |
| `review-gate` | 希望新功能交付前强制过一遍独立代码审查或结构化自审 |

### 编辑器兼容矩阵

`lane-driven` 只依赖标准 Markdown 与原生 Git（纯文件生成，无 Windows 符号链接坑），不限编程语言与技术栈：

| 工具 / 编辑器 | 规范入口 | 技能加载 | 差异说明 |
|---|---|---|---|
| **Cursor / Grok Build** | `AGENTS.md` + `.cursor/rules/sflanes.mdc` | `.agents/skills/` & `.claude/skills/` | 支持自动同步聊天标题状态前缀 |
| **Claude Code** | `CLAUDE.md`（薄指针） | `.claude/skills/<name>/SKILL.md` | 状态行 + `lane ls` 完整闭环 |
| **OpenAI Codex CLI / OpenCode** | 原生读取 `AGENTS.md` | `.agents/skills/<name>/SKILL.md` | 终端多路 worktree 体验极佳 |
| **GitHub Copilot (VS Code)** | `AGENTS.md` + `.github/copilot-instructions.md` | 按需读取 `.agents/skills/` | 状态行 + `lane ls` 完整闭环 |
| **Windsurf / Gemini CLI** | `AGENTS.md` + 可选 `.windsurf/rules/` / `GEMINI.md` | 按需读取 `.agents/skills/` | 状态行 + `lane ls` 完整闭环 |

## 许可协议

MIT + NO CLAUDE License (MITNC-1.0) —— 详见 [LICENSE](LICENSE)。
