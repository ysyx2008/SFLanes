import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const TEMPLATES_DIR = path.join(HERE, 'templates')

function readTemplate(lang, ...parts) {
  const safeLang = lang === 'zh' ? 'zh' : 'en'
  return fs.readFileSync(path.join(TEMPLATES_DIR, safeLang, ...parts), 'utf8')
}

function interpolate(text, vars) {
  return text.replace(/\{\{([A-Z0-9_]+)\}\}/g, (_, key) => vars[key] ?? '')
}

function buildVars(config) {
  const isEmoji = config.tagStyle === 'emoji'
  const isZh = config.lang === 'zh'
  const startPrefix = isEmoji
    ? (isZh ? '🟡开始/' : '🟡start/')
    : 'batch-start/'
  const endPrefix = isEmoji
    ? (isZh ? '🟢结束/' : '🟢end/')
    : 'batch-end/'

  const reviewHintZh = config.reviewCommand
    ? `，或运行 \`lane open <名字>\` 启动 \`${config.reviewCommand}\``
    : ''
  const reviewHintEn = config.reviewCommand
    ? `, or run \`lane open <name>\` to launch \`${config.reviewCommand}\``
    : ''

  return {
    PROJECT_NAME: config.projectName || 'Project',
    INTEGRATION_BRANCH: config.integrationBranch || 'main',
    PARENT_CONFIG_KEY: config.parentConfigKey || 'sflanes-parent',
    START_TAG_PREFIX: startPrefix,
    END_TAG_PREFIX: endPrefix,
    REVIEW_HINT_ZH: reviewHintZh,
    REVIEW_HINT_EN: reviewHintEn,
  }
}

function renderPointer(lang, editor) {
  const isZh = lang === 'zh'
  if (editor === 'cursor') {
    const body = isZh
      ? '先完整读取仓库根目录 `AGENTS.md`。若已完整加载且未变化，不重复读。\n\n@AGENTS.md\n'
      : 'Read the repository root `AGENTS.md` in full at the start of a session. Do not re-read if already loaded and unchanged.\n\n@AGENTS.md\n'
    return {
      relPath: path.join('.cursor', 'rules', 'sflanes.mdc'),
      content: `---\ndescription: Lane-Driven Development human-agent collaboration protocol entry\nalwaysApply: true\n---\n\n${body}`,
    }
  }
  if (editor === 'claude') {
    const body = isZh
      ? '# 协作规范入口\n\n先完整读取仓库根目录 `AGENTS.md`。若已完整加载且未变化，不重复读。\n\n@AGENTS.md\n'
      : '# Collaboration Protocol Entry\n\nRead the repository root `AGENTS.md` in full at the start of a session. Do not re-read if already loaded and unchanged.\n\n@AGENTS.md\n'
    return { relPath: 'CLAUDE.md', content: body }
  }
  if (editor === 'copilot') {
    const body = isZh
      ? '# 协作规范入口\n\n先完整读取仓库根目录 `AGENTS.md`，并按其中规则与 `.agents/skills/` 中的专项技能开展协作。\n'
      : '# Collaboration Protocol Entry\n\nRead the repository root `AGENTS.md` in full and follow its rules along with on-demand skills under `.agents/skills/`.\n'
    return { relPath: path.join('.github', 'copilot-instructions.md'), content: body }
  }
  if (editor === 'windsurf') {
    const body = isZh
      ? '# SFLanes 协作规范入口\n\n先完整读取仓库根目录 `AGENTS.md` 并遵循其中的协作流程。\n'
      : '# SFLanes Protocol Entry\n\nRead the repository root `AGENTS.md` in full and follow its collaboration workflow.\n'
    return { relPath: path.join('.windsurf', 'rules', 'sflanes.md'), content: body }
  }
  if (editor === 'gemini') {
    const body = isZh
      ? '# 协作规范入口\n\n先完整读取仓库根目录 `AGENTS.md` 并遵循其中的协作流程。\n'
      : '# Collaboration Protocol Entry\n\nRead the repository root `AGENTS.md` in full and follow its collaboration workflow.\n'
    return { relPath: 'GEMINI.md', content: body }
  }
  return null
}

function renderIdeasTemplate(lang) {
  if (lang === 'zh') {
    return `# 想法本

> 上次对照提交：未对照

收容产品点子与灵感；不是必须做完的待办清单。

## 未完成

## 做成了但不上线

## 已完成

## 不做了
`
  }
  return `# Ideas Log

> Last reconciled: Never

Inbox for product ideas and rough inspirations—not a mandatory backlog.

## Open

## Parked (Built, Not Shipped)

## Shipped

## Dropped
`
}

/**
 * Render all files SFLanes wants to generate for a given project config.
 * Returns an array of `{ relPath, content }`.
 */
export function renderProjectFiles(config) {
  const lang = config.lang === 'zh' ? 'zh' : 'en'
  const vars = buildVars(config)
  const modules = new Set(config.modules || [])
  const editors = new Set(config.editors || ['cursor', 'claude', 'codex'])

  const sections = [
    readTemplate(lang, 'header.md'),
    readTemplate(lang, 'core.md'),
  ]

  const orderedModules = [
    'worktree-lanes',
    'batch-tags',
    'spec-driven',
    'arch-guardrails',
    'ideas-log',
    'review-gate',
  ]
  for (const mod of orderedModules) {
    if (modules.has(mod)) {
      sections.push(readTemplate(lang, `${mod}.md`))
    }
  }

  const agentsMd = interpolate(
    sections.map((s) => s.trimEnd()).join('\n\n') + '\n',
    vars,
  )

  const files = [{ relPath: 'AGENTS.md', content: agentsMd }]

  // Editor thin pointers (Codex / OpenCode read root AGENTS.md natively)
  for (const editor of ['cursor', 'claude', 'copilot', 'windsurf', 'gemini']) {
    if (editors.has(editor)) {
      const ptr = renderPointer(lang, editor)
      if (ptr) files.push(ptr)
    }
  }

  // Skills: always include commit-scoped-changes; include module-matched skills
  const skillNames = ['commit-scoped-changes']
  if (modules.has('spec-driven')) skillNames.push('spec-management')
  if (modules.has('ideas-log')) skillNames.push('maintain-ideas')

  for (const name of skillNames) {
    const skillContent = interpolate(
      readTemplate(lang, 'skills', `${name}.md`),
      vars,
    )
    files.push({
      relPath: path.join('.agents', 'skills', name, 'SKILL.md'),
      content: skillContent,
    })
    // Pure-file copy for Claude Code (avoids Windows symlink pitfalls)
    if (editors.has('claude')) {
      files.push({
        relPath: path.join('.claude', 'skills', name, 'SKILL.md'),
        content: skillContent,
      })
    }
  }

  if (modules.has('ideas-log')) {
    files.push({
      relPath: path.join('docs', 'ideas.md'),
      content: renderIdeasTemplate(lang),
    })
  }

  return files
}
