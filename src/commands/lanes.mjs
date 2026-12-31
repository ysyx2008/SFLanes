import { execFileSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { DEFAULT_CONFIG, readConfig } from '../config.mjs'

function git(cwd, args) {
  try {
    return execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    return null
  }
}

/**
 * Best-effort fallback for team / multi-machine workflows:
 * if local git config has no parent recorded, ask GitHub CLI for the branch's PR base branch.
 * Fails silently with null when offline, no remote, no gh CLI, or no PR exists.
 */
export function defaultLookupPrBase(repoDir, branch) {
  const remotes = git(repoDir, ['remote'])
  if (!remotes) return null
  try {
    const out = execFileSync(
      'gh',
      ['pr', 'view', branch, '--json', 'baseRefName', '-q', '.baseRefName'],
      {
        cwd: repoDir,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
        timeout: 3000,
      },
    ).trim()
    return out || null
  } catch {
    return null
  }
}

function formatAgo(unixSeconds, isZh) {
  const minutes = Math.max(0, Math.round((Date.now() / 1000 - Number(unixSeconds)) / 60))
  if (minutes < 60) return isZh ? `${minutes} 分钟前` : `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return isZh ? `${hours} 小时前` : `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days < 14) return isZh ? `${days} 天前` : `${days}d ago`
  const weeks = Math.round(days / 7)
  return isZh ? `${weeks} 周前` : `${weeks}w ago`
}

export function collectLanes(cwd, options = {}) {
  const {
    prFallback = true,
    lookupPrBase = defaultLookupPrBase,
  } = options

  const commonDir = git(cwd, ['rev-parse', '--git-common-dir'])
  if (!commonDir) {
    throw new Error('Not inside a Git repository.')
  }
  const mainRepo = path.dirname(path.resolve(cwd, commonDir))
  const config = readConfig(mainRepo) || readConfig(cwd) || DEFAULT_CONFIG
  const integration = config.integrationBranch || 'main'
  const parentKey = config.parentConfigKey || 'sflanes-parent'

  const out = git(mainRepo, ['worktree', 'list', '--porcelain'])
  if (out === null) {
    throw new Error('Failed to list Git worktrees.')
  }

  const trees = []
  let cur = null
  for (const line of out.split('\n')) {
    if (line.startsWith('worktree ')) {
      cur = { path: line.slice(9) }
      trees.push(cur)
    } else if (cur && line.startsWith('branch ')) {
      cur.branch = line.slice(7).replace(/^refs\/heads\//, '')
    } else if (cur && line === 'detached') {
      cur.detached = true
    }
  }

  const canon = (p) => {
    try {
      return fs.realpathSync(p)
    } catch {
      return path.resolve(p)
    }
  }
  const mainRepoCanon = canon(mainRepo)
  const laneTrees = trees.filter(
    (t) => canon(t.path) !== mainRepoCanon && fs.existsSync(t.path),
  )

  const lanes = laneTrees.map((tree) => {
    const branch = tree.branch || '(detached)'
    let recordedParent = tree.branch
      ? git(mainRepo, ['config', '--local', `branch.${tree.branch}.${parentKey}`])
      : null
    let parentSource = recordedParent ? 'local' : 'default'

    if (!recordedParent && tree.branch && prFallback) {
      const prBase = lookupPrBase(mainRepo, tree.branch)
      if (prBase) {
        git(mainRepo, ['config', '--local', `branch.${tree.branch}.${parentKey}`, prBase])
        recordedParent = prBase
        parentSource = 'pr-cached'
      }
    }

    const baseBranch = recordedParent || integration
    const baseExists = git(mainRepo, ['rev-parse', '--verify', '--quiet', `${baseBranch}^{commit}`]) !== null
    const tip = git(tree.path, ['rev-parse', '--verify', '--quiet', 'HEAD'])

    const count = (range) => {
      const n = git(mainRepo, ['rev-list', '--count', range])
      return n === null ? null : Number(n)
    }

    const ahead = tip && baseExists ? count(`${baseBranch}..${tip}`) : null
    const behind = tip && baseExists ? count(`${tip}..${baseBranch}`) : null
    const statusRaw = git(tree.path, ['status', '--porcelain'])
    const dirty = statusRaw === null ? null : statusRaw.split('\n').filter(Boolean).length
    const logLine = tip ? git(tree.path, ['log', '-1', '--format=%ct\t%s']) : null
    const [committedAt, subject] = logLine ? logLine.split('\t') : [null, '']
    const description = tree.branch
      ? git(mainRepo, ['config', `branch.${tree.branch}.description`]) || ''
      : ''

    return {
      branch,
      path: tree.path,
      detached: Boolean(tree.detached),
      parentBranch: recordedParent,
      parentSource,
      compareBase: baseBranch,
      baseExists,
      ahead,
      behind,
      dirty,
      committedAt: committedAt ? Number(committedAt) : null,
      subject: subject || '',
      description: description.split('\n')[0] || '',
    }
  })

  return { mainRepo, config, lanes }
}

function pickLane(lanes, query) {
  const q = query.toLowerCase()
  const exact = lanes.filter(
    (l) => l.branch.toLowerCase() === q || path.basename(l.path).toLowerCase() === q,
  )
  if (exact.length === 1) return exact[0]
  const hits = lanes.filter(
    (l) => l.branch.toLowerCase().includes(q) || l.path.toLowerCase().includes(q),
  )
  if (hits.length === 1) return hits[0]
  if (hits.length === 0) {
    throw new Error(`No worktree lane matched "${query}". Run \`sfl lanes\` to see active lanes.`)
  }
  const names = hits.map((h) => h.branch).join(', ')
  throw new Error(`Multiple lanes matched "${query}": ${names}. Please be more specific.`)
}

export async function runLanes({ cwd, args, flags }) {
  const prFallback = !flags['no-pr-fallback']
  const { mainRepo, config, lanes } = collectLanes(cwd, { prFallback })
  const isZh = (flags.lang ? flags.lang === 'zh' : config.lang === 'zh')

  if (args[0] === 'open') {
    const query = args[1]
    if (!query) {
      throw new Error(isZh ? '请指定要打开的泳道名：`sfl lanes open <名字>`' : 'Please specify a lane: `sfl lanes open <name>`')
    }
    const lane = pickLane(lanes, query)
    const cmdStr = typeof flags.cmd === 'string' ? flags.cmd : config.reviewCommand
    if (!cmdStr) {
      throw new Error(
        isZh
          ? `未配置验收启动命令。请在 .agents/sflanes.json 中设置 reviewCommand，或传入 --cmd "<命令>"。\n泳道目录：${lane.path}`
          : `No reviewCommand configured in .agents/sflanes.json. Pass --cmd "<command>" or set reviewCommand.\nLane path: ${lane.path}`,
      )
    }
    console.log(
      isZh
        ? `在泳道 ${lane.branch} (${lane.path}) 启动：${cmdStr}`
        : `Launching in lane ${lane.branch} (${lane.path}): ${cmdStr}`,
    )
    const child = spawn(cmdStr, { cwd: lane.path, stdio: 'inherit', shell: true })
    await new Promise((resolve, reject) => {
      child.on('error', reject)
      child.on('exit', (code) => {
        if (code && code !== 0) process.exitCode = code
        resolve()
      })
    })
    return
  }

  if (flags.json) {
    console.log(JSON.stringify({ mainRepo, integrationBranch: config.integrationBranch, lanes }, null, 2))
    return
  }

  if (lanes.length === 0) {
    console.log(isZh ? '当前没有活跃的工作树泳道。' : 'No active worktree lanes.')
    return
  }

  for (const l of lanes) {
    console.log(`\n■ ${l.branch}`)
    if (l.description) {
      const cleaned = l.description.replace(/^(?:状态[：:]\s*|Status:\s*)/i, '')
      console.log(isZh ? `  状态：${cleaned}` : `  Status: ${cleaned}`)
    }
    let parentLabel
    if (l.parentBranch) {
      const suffix = !l.baseExists
        ? (isZh ? ' (⚠ 分支不存在)' : ' (⚠ missing)')
        : l.parentSource === 'pr-cached'
          ? (isZh ? ' (已从远端 PR 同步并缓存)' : ' (synced from PR base & cached)')
          : ''
      parentLabel = `${l.parentBranch}${suffix}`
    } else {
      parentLabel = isZh
        ? `未记录（默认对比 ${l.compareBase}）`
        : `not recorded (comparing with ${l.compareBase})`
    }
    console.log(isZh ? `  父分支：${parentLabel}` : `  Parent: ${parentLabel}`)

    const facts = []
    if (l.ahead !== null && l.ahead > 0) {
      facts.push(isZh ? `领先 ${l.compareBase} ${l.ahead} 个提交` : `${l.ahead} commit(s) ahead of ${l.compareBase}`)
    }
    if (l.behind !== null && l.behind > 0) {
      facts.push(isZh ? `落后 ${l.compareBase} ${l.behind} 个提交` : `${l.behind} commit(s) behind ${l.compareBase}`)
    }
    if (l.ahead === 0 && l.dirty === 0) {
      facts.push(isZh ? '无未合入提交' : 'no unmerged commits')
    }
    if (l.dirty !== null && l.dirty > 0) {
      facts.push(isZh ? `⚠ ${l.dirty} 处未提交改动` : `⚠ ${l.dirty} uncommitted change(s)`)
    }
    if (l.detached) {
      facts.push(isZh ? '⚠ 处于 detached HEAD' : '⚠ detached HEAD')
    }
    if (facts.length > 0) {
      console.log(`  ${facts.join(isZh ? '；' : '; ')}`)
    }
    if (l.subject) {
      const when = l.committedAt ? formatAgo(l.committedAt, isZh) : ''
      console.log(isZh ? `  最近提交：${when}，${l.subject}` : `  Last commit: ${when}, ${l.subject}`)
    }
    console.log(isZh ? `  目录：${l.path}` : `  Path: ${l.path}`)
  }
  console.log('')
}
