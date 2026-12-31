import readline from 'node:readline/promises'
import { stdin as input, stdout as output } from 'node:process'
import { CONFIG_REL_PATH, readConfig } from '../config.mjs'
import { applyWrites, planWrites } from '../fs-safe.mjs'
import { renderProjectFiles } from '../render.mjs'
import { buildAiMergePrompt } from './init.mjs'

export async function runUpgrade({ cwd, flags }) {
  const config = readConfig(cwd)
  if (!config) {
    throw new Error(`Missing ${CONFIG_REL_PATH}. Run \`sfl init\` first.`)
  }
  const dryRun = Boolean(flags['dry-run'])
  const interactive = Boolean(process.stdin.isTTY && !flags.yes && !flags.y && !flags.json)
  const isZh = config.lang === 'zh'

  const files = renderProjectFiles(config)
  const plan = planWrites(cwd, files)
  const realConflicts = plan.conflicts.filter((c) => !c.identical)

  let onConflict = flags['on-conflict'] === 'skip' ? 'skip' : 'pending'

  if (interactive && realConflicts.length > 0 && !flags['on-conflict']) {
    const rl = readline.createInterface({ input, output })
    try {
      console.log(
        isZh
          ? '\n以下已有文件与新版模板存在差异（不会覆盖原文件）：'
          : '\nExisting files differ from the latest templates (original files will not be overwritten):',
      )
      for (const c of realConflicts) console.log(`  - ${c.relPath}`)
      const ans = (
        await rl.question(
          isZh
            ? '是否将新版模板写入 .agents/.sflanes-pending/ 交给 AI 语义升级？(Y/n): '
            : 'Stage updated templates in .agents/.sflanes-pending/ for AI semantic merge? (Y/n): ',
        )
      )
        .trim()
        .toLowerCase()
      if (ans === 'n' || ans === 'no') {
        console.log(isZh ? '已取消升级。' : 'Upgrade cancelled.')
        return
      }
      onConflict = 'pending'
    } finally {
      rl.close()
    }
  }

  const result = applyWrites(cwd, plan, { onConflict, dryRun })
  const payload = {
    dryRun,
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

  if (result.created.length === 0 && result.pending.length === 0) {
    console.log(isZh ? '所有泳道式编程规范文件均已是最新。' : 'All Lane-Driven protocol files are already up to date.')
    return
  }

  if (result.created.length > 0) {
    console.log(isZh ? '已补齐缺失文件：' : 'Created missing files:')
    for (const f of result.created) console.log(`  + ${f}`)
  }
  if (result.pending.length > 0) {
    console.log(isZh ? '已将更新模板放入待合并目录：' : 'Staged updated templates for semantic merge:')
    for (const p of result.pending) console.log(`  ! ${p.target}  <--  ${p.incoming}`)
    console.log(isZh ? '\n--- 可直接发给 AI 的升级指令 ---' : '\n--- Next step for your AI ---')
    console.log(payload.aiMergePrompt)
    console.log('--------------------------------')
  }
}
