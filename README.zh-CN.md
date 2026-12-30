# SFLanes

**多 Agent 并行协作协议与轻量 CLI 工具** —— 沉淀自 [SailFish（旗鱼）](https://github.com/ysyx2008/SailFish) 真实多路并行开发实践。

[English](README.md) | [简体中文](README.zh-CN.md)

SFLanes 将实战中反复打磨出来的人机协作协议打包成**零依赖、可按需装配**的规范与轻量命令行工具：隔离的 Git 工作树泳道、显式父分支合入链、统一状态看板、SPEC 契约驱动，以及全编辑器通用的无破坏初始化机制。

## 为什么做 SFLanes？

市面上大多数公开的 `AGENTS.md` / `.cursorrules` 只是编码风格清单，而多路 AI 并行开发真正容易翻车的是**工程协作边界**。SFLanes 专门解决这些问题：

- **唯一正文，多工具不漂移**：根目录 `AGENTS.md` 是唯一权威正文；`CLAUDE.md`、`.cursor/rules/sflanes.mdc`、`.github/copilot-instructions.md` 均只做 3 行薄指针，专项流程放 `.agents/skills/` 按需读取。
- **多路 Worktree + 显式父分支链**：原生 `git worktree` 没有父子关系。SFLanes 用本地 `git config`（`branch.<子分支>.sflanes-parent`）显式记录合入目标，换电脑或接手队友分支时自动兜底读取远端 PR 的 `base` 分支并缓存回本机，杜绝 AI 猜错分支或越级误合。
- **AI 原生防覆盖机制**：缺失或空文件直接干净写入；已有非空文件**绝不覆盖，也不往原文件里硬塞注释标记**——新模板放入 `.agents/.sflanes-pending/`，并输出配对清单与合并提示词，交由你的 AI 做语义级融合。
- **零侵入，不限技术栈**：不往目标仓库塞任何依赖，Python / Go / Rust / Node / Electron 项目一律适用；纯文件生成，无 Windows 符号链接坑。

## 快速开始

```bash
# 直接用 npx 运行（零安装）
npx sailfish-lanes init --lang zh

# 或全局安装，享受 3 字母短命令 `sfl`
npm install -g sailfish-lanes
sfl init --lang zh
```

### AI / 非交互模式一键装配

```bash
npx sailfish-lanes init --yes --lang zh --branch develop \
  --modules worktree-lanes,batch-tags,spec-driven,ideas-log,review-gate \
  --editors cursor,claude,codex,copilot \
  --tag-style emoji \
  --json
```

## 核心命令（只有 4 个）

| 命令 | 作用 |
|---|---|
| `sfl init` | 30 秒生成 `AGENTS.md`、多编辑器薄入口和通用技能。人类交互时检测到已有文件会先确认；AI 非交互调用绝不卡死。 |
| `sfl lanes` | 一眼扫视所有活跃 Git 工作树泳道：分支名、显式父分支、当前状态、领先/落后提交数、未提交改动数与路径。运行 `sfl lanes open <名字>` 一键启动验收命令。 |
| `sfl doctor` | 一键体检：配置是否有效、入口文件是否齐备、是否还有未处理完的 `.agents/.sflanes-pending/`、父分支记录是否悬空。 |
| `sfl upgrade` | 安全升级协议模板——绝不覆盖已有定制内容，将新版模板落入 `.agents/.sflanes-pending/` 交由 AI 语义合入。 |

## 可插拔协议模块

按项目体量按需勾选，不必一上来背全套：

- **Core（默认必选）**：唯一正文 `AGENTS.md`、清晰人机分工、最小改动边界、提交节奏与统一任务状态行。
- **`worktree-lanes`**：多路 Git 工作树策略、显式父分支记录、逐级授权 `--no-ff` 合入与安全清理。
- **`batch-tags`**：每次合入打头尾附注标签（默认 `batch-start/<name>` / `batch-end/<name>`，也支持 `--tag-style emoji` 的 `🟡开始/` 与 `🟢结束/`）。
- **`spec-driven`**：面向人类可验收的模块 `SPEC.md`（设计目标 > 行为契约，不堆内部源码细节）+ `docs/plans/` 方案与 `done-` 归档。
- **`ideas-log`**：`docs/ideas.md` 想法收容箱与提交前自动状态同步技能。
- **`review-gate`**：交付前独立代码审查清单与无审查工具时的诚实降级规范。

## 编辑器兼容矩阵

| 工具 / 编辑器 | 规范入口 | 技能加载 | 说明 |
|---|---|---|---|
| **Cursor / Grok Build** | `AGENTS.md` + `.cursor/rules/sflanes.mdc` | `.agents/skills/` & `.claude/skills/` | 支持自动同步聊天标题状态前缀 |
| **Claude Code** | `CLAUDE.md`（薄指针） | `.claude/skills/<name>/SKILL.md` | 纯文件生成（兼容 Windows，无软链坑） |
| **OpenAI Codex CLI / OpenCode** | 原生读取 `AGENTS.md` | `.agents/skills/<name>/SKILL.md` | 终端多路 worktree 体验极佳 |
| **GitHub Copilot (VS Code)** | `AGENTS.md` + `.github/copilot-instructions.md` | 按 `AGENTS.md` 指引按需读取 `.agents/skills/` | 通过状态行 + `sfl lanes` 完整闭环 |
| **Windsurf / Gemini CLI** | `AGENTS.md` + 可选 `.windsurf/rules/` / `GEMINI.md` | 按需读取 `.agents/skills/` | 通过状态行 + `sfl lanes` 完整闭环 |

## 开源协议

MIT
