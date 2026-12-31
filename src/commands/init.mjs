import { execFileSync } from 'node:child_process'
import path from 'node:path'
import readline from 'node:readline/promises'
import { stdin as input, stdout as output } from 'node:process'
import {
  AVAILABLE_MODULES,
  DEFAULT_CONFIG,
  readConfig,
  writeConfig,
} from '../config.mjs'
import { PENDING_DIR_REL, applyWrites, planWrites } from '../fs-safe.mjs'
import { renderProjectFiles } from '../render.mjs'

function detectGitBranch(cwd) {
  try {
    const branches = execFileSync('git', ['branch', '--format=%(refname:short)'], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
    if (branches.includes('develop')) return 'develop'
    if (branches.includes('main')) return 'main'
    if (branches.includes('master')) return 'master'
    return branches[0] || 'main'
  } catch {
    return 'main'
  }
}

function parseListFlag(value, fallback) {
  if (typeof value !== 'string' || !value.trim()) return fallback
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

export function buildAiMergePrompt(pending, lang) {
  const pairs = pending.map((p) => `- ${p.target}  <--  ${p.incoming}`).join('\n')
  if (lang === 'zh') {
    return `请对比以下已有文件与泳道式编程（lane-driven）待合并模板，保留项目原有约定，将协作规范自然融合进去并消除重复或冲突；完成后删除 \`${PENDING_DIR_REL}\` 目录，并运行 \`lane doctor\` 验证：\n${pairs}`
  }
  return `Please semantically merge each Lane-Driven Development incoming template into the existing file below, preserving project-specific conventions and resolving any duplicates or conflicts. Once merged, delete \`${PENDING_DIR_REL}\` and run \`lane doctor\` to verify:\n${pairs}`
}

export async function runInit({ cwd, flags }) {
  const existingConfig = readConfig(cwd)
  const interactive = Boolean(process.stdin.isTTY && !flags.yes && !flags.y && !flags.json)
  const dryRun = Boolean(flags['dry-run'])

  let config = {
    ...DEFAULT_CONFIG,
    projectName: path.basename(cwd),
    integrationBranch: detectGitBranch(cwd),
    ...(existingConfig || {}),
  }

  let rl = null
  const ask = async (question, fallback) => {
    const suffix = fallback ? ` [${fallback}]` : ''
    const ans = (await rl.question(`${question}${suffix}: `)).trim()
    return ans || fallback
  }

  try {
    if (interactive) {
      rl = readline.createInterface({ input, output })
      console.log('\nLane-Driven Development Setup — Multi-Agent Parallel Collaboration Protocol\n')
      const langAns = await ask('Protocol language (en / zh)', config.lang)
      config.lang = langAns.toLowerCase().startsWith('zh') ? 'zh' : 'en'

      const isZh = config.lang === 'zh'
      config.projectName = await ask(isZh ? '项目名称' : 'Project name', config.projectName)
      config.integrationBranch = await ask(
        isZh ? '主集成分支名（如 main / develop）' : 'Integration branch (e.g. main / develop)',
        config.integrationBranch,
      )
      const modAns = await ask(
        isZh
          ? `启用模块（逗号分隔，可选: ${AVAILABLE_MODULES.join(',')}）`
          : `Modules (comma-separated, available: ${AVAILABLE_MODULES.join(',')})`,
        config.modules.join(','),
      )
      config.modules = parseListFlag(modAns, config.modules)

      const edAns = await ask(
        isZh
          ? '生成入口的编辑器（cursor,claude,codex,copilot,windsurf,gemini）'
          : 'Editor entry points (cursor,claude,codex,copilot,windsurf,gemini)',
        config.editors.join(','),
      )
      config.editors = parseListFlag(edAns, config.editors)

      config.reviewCommand = await ask(
        isZh
          ? '验收启动命令（可选，供 sfl lanes open 使用，留空跳过）'
          : 'Review launch command (optional, used by `sfl lanes open`, leave blank to skip)',
        config.reviewCommand,
      )
    }

    // CLI flags always take precedence
    if (typeof flags.lang === 'string') {
      config.lang = flags.lang.toLowerCase().startsWith('zh') ? 'zh' : 'en'
    }
    if (typeof flags.name === 'string') config.projectName = flags.name
    if (typeof flags.branch === 'string') config.integrationBranch = flags.branch
    if (typeof flags.modules === 'string') config.modules = parseListFlag(flags.modules, config.modules)
    if (typeof flags.editors === 'string') config.editors = parseListFlag(flags.editors, config.editors)
    if (typeof flags['tag-style'] === 'string') {
      config.tagStyle = flags['tag-style'] === 'emoji' ? 'emoji' : 'plain'
    }
    if (typeof flags.review === 'string') config.reviewCommand = flags.review

    const files = renderProjectFiles(config)
    const plan = planWrites(cwd, files)
    const realConflicts = plan.conflicts.filter((c) => !c.identical)

    let onConflict = flags['on-conflict'] === 'skip' ? 'skip' : 'pending'

    // In interactive mode, explicitly confirm with the user when existing non-empty files are detected
    if (interactive && realConflicts.length > 0 && !flags['on-conflict']) {
      const isZh = config.lang === 'zh'
      console.log(
        isZh
          ? '\n检测到以下已有非空文件（lane-driven 绝不会直接覆盖原文件）：'
          : '\nExisting non-empty files detected (lane-driven never overwrites existing files):',
      )
      for (const c of realConflicts) {
        console.log(`  - ${c.relPath}`)
      }
      console.log(
        isZh
          ? '\n请选择处理方式：\n  1) 写入 .agents/.sflanes-pending/，交由你的 AI 智能语义合并（推荐）\n  2) 跳过这些已有文件\n  3) 取消本次初始化'
          : '\nHow would you like to handle them?\n  1) Write templates to .agents/.sflanes-pending/ for your AI to semantically merge (Recommended)\n  2) Skip existing files\n  3) Cancel setup',
      )
      const choice = await ask(isZh ? '请输入选项 (1/2/3)' : 'Choose (1/2/3)', '1')
      if (choice === '3') {
        console.log(isZh ? '已取消初始化，未修改任何文件。' : 'Setup cancelled. No files were modified.')
        return
      }
      onConflict = choice === '2' ? 'skip' : 'pending'
    }

    const result = applyWrites(cwd, plan, { onConflict, dryRun })
    const configWrite = writeConfig(cwd, config, { dryRun })

    const payload = {
      dryRun,
      configPath: path.relative(cwd, configWrite.path),
      created: result.created,
      unchanged: result.unchanged,
      skipped: result.skipped,
      pending: result.pending,
      aiMergePrompt: result.pending.length > 0 ? buildAiMergePrompt(result.pending, config.lang) : null,
    }

    if (flags.json) {
      console.log(JSON.stringify(payload, null, 2))
      return
    }

    const isZh = config.lang === 'zh'
    console.log(dryRun ? (isZh ? '\n[演练模式 --dry-run] 未写入任何文件：' : '\n[Dry Run] No files written:') : '')
    if (result.created.length > 0) {
      console.log(isZh ? '已直接写入：' : 'Created:')
      for (const f of result.created) console.log(`  + ${f}`)
    }
    if (result.unchanged.length > 0) {
      console.log(isZh ? '已是最新（未改动）：' : 'Already up to date:')
      for (const f of result.unchanged) console.log(`  = ${f}`)
    }
    if (result.skipped.length > 0) {
      console.log(isZh ? '已跳过（保留原文件）：' : 'Skipped (existing files untouched):')
      for (const f of result.skipped) console.log(`  ~ ${f}`)
    }
    if (result.pending.length > 0) {
      console.log(
        isZh
          ? '\n以下已有文件未改动，新模板已放入待合并目录：'
          : '\nExisting files untouched; incoming templates staged for AI semantic merge:',
      )
      for (const p of result.pending) {
        console.log(`  ! ${p.target}  <--  ${p.incoming}`)
      }
      console.log(isZh ? '\n--- 可直接发给 AI 的合并指令 ---' : '\n--- Next step for your AI ---')
      console.log(payload.aiMergePrompt)
      console.log('--------------------------------')
    }
    console.log(
      isZh
        ? `\n配置已记录至 ${payload.configPath}。运行 \`sfl doctor\` 可随时检查规范健康度。`
        : `\nConfig saved to ${payload.configPath}. Run \`sfl doctor\` anytime to verify protocol health.`,
    )
  } finally {
    if (rl) rl.close()
  }
}
