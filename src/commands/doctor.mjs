import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { CONFIG_REL_PATH, readConfig } from '../config.mjs'
import { PENDING_DIR_REL, listPendingFiles } from '../fs-safe.mjs'
import { renderProjectFiles } from '../render.mjs'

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

export function diagnoseRepo(cwd) {
  const checks = []
  const config = readConfig(cwd)

  if (!config) {
    checks.push({
      level: 'error',
      code: 'CONFIG_MISSING',
      message: `Missing ${CONFIG_REL_PATH}. Run \`sfl init\` first.`,
    })
    return { ok: false, checks }
  }

  checks.push({
    level: 'ok',
    code: 'CONFIG_OK',
    message: `Loaded ${CONFIG_REL_PATH} (lang=${config.lang}, branch=${config.integrationBranch}).`,
  })

  // Check expected files exist and are non-empty
  const expectedFiles = renderProjectFiles(config)
  for (const f of expectedFiles) {
    const abs = path.join(cwd, f.relPath)
    if (!fs.existsSync(abs) || fs.readFileSync(abs, 'utf8').trim().length === 0) {
      checks.push({
        level: 'warn',
        code: 'FILE_MISSING',
        message: `Expected protocol file is missing or empty: ${f.relPath}`,
      })
    }
  }

  // Check pending merges
  const pendingFiles = listPendingFiles(cwd)
  if (pendingFiles.length > 0) {
    checks.push({
      level: 'warn',
      code: 'PENDING_MERGES',
      message: `${pendingFiles.length} pending merge file(s) remain in ${PENDING_DIR_REL}: ${pendingFiles.join(', ')}`,
    })
  } else {
    checks.push({
      level: 'ok',
      code: 'NO_PENDING',
      message: `No pending merges in ${PENDING_DIR_REL}.`,
    })
  }

  // Check recorded parent branches in git config
  const parentKey = config.parentConfigKey || 'sflanes-parent'
  const rawParents = git(cwd, ['config', '--local', '--get-regexp', `^branch\\..*\\.${parentKey}$`])
  if (rawParents) {
    for (const line of rawParents.split('\n').filter(Boolean)) {
      const spaceIdx = line.indexOf(' ')
      if (spaceIdx === -1) continue
      const fullKey = line.slice(0, spaceIdx)
      const parentBranch = line.slice(spaceIdx + 1).trim()
      const childBranch = fullKey.slice('branch.'.length, fullKey.length - (`.${parentKey}`).length)
      const childExists = git(cwd, ['rev-parse', '--verify', '--quiet', `refs/heads/${childBranch}`]) !== null
      if (!childExists) continue
      const parentExists = git(cwd, ['rev-parse', '--verify', '--quiet', `${parentBranch}^{commit}`]) !== null
      if (!parentExists) {
        checks.push({
          level: 'warn',
          code: 'DANGLING_PARENT',
          message: `Branch "${childBranch}" points to missing parent branch "${parentBranch}".`,
        })
      }
    }
  }

  const hasIssues = checks.some((c) => c.level === 'error' || c.level === 'warn')
  return { ok: !hasIssues, checks }
}

export async function runDoctor({ cwd, flags }) {
  const report = diagnoseRepo(cwd)
  if (flags.json) {
    console.log(JSON.stringify(report, null, 2))
    if (!report.ok) process.exitCode = 1
    return
  }

  for (const item of report.checks) {
    const icon = item.level === 'ok' ? '✓' : item.level === 'warn' ? '!' : '✗'
    console.log(`${icon} [${item.code}] ${item.message}`)
  }
  console.log(report.ok ? '\nAll Lane-Driven checks passed.' : '\nLane-Driven doctor found items to review.')
  if (!report.ok) process.exitCode = 1
}
