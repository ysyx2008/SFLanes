import fs from 'node:fs'
import path from 'node:path'

export const PENDING_DIR_REL = path.join('.agents', '.sflanes-pending')

export function pendingDirOf(rootDir) {
  return path.join(rootDir, PENDING_DIR_REL)
}

/**
 * A file is considered "empty" if it does not exist or contains only whitespace.
 */
export function isMissingOrEmpty(filePath) {
  if (!fs.existsSync(filePath)) return true
  const content = fs.readFileSync(filePath, 'utf8')
  return content.trim().length === 0
}

/**
 * Inspect planned files before writing anything.
 * Splits targets into `direct` (missing or empty -> safe to write directly)
 * and `conflicts` (existing non-empty files -> never overwritten).
 */
export function planWrites(rootDir, files) {
  const direct = []
  const conflicts = []
  for (const item of files) {
    const absPath = path.join(rootDir, item.relPath)
    if (isMissingOrEmpty(absPath)) {
      direct.push({ ...item, absPath })
    } else {
      const existing = fs.readFileSync(absPath, 'utf8')
      const identical = existing === item.content
      conflicts.push({ ...item, absPath, identical })
    }
  }
  return { direct, conflicts }
}

/**
 * Apply planned writes with strict non-overwrite guarantee:
 * - Missing or empty files are written directly.
 * - Existing non-empty files are NEVER modified:
 *   - If content is already identical -> 'unchanged'
 *   - If onConflict === 'pending' -> written to `.agents/.sflanes-pending/<relPath>`
 *   - If onConflict === 'skip'    -> untouched ('skipped')
 */
export function applyWrites(rootDir, plan, options = {}) {
  const { onConflict = 'pending', dryRun = false } = options
  const created = []
  const unchanged = []
  const skipped = []
  const pending = []

  const writeFile = (targetPath, content) => {
    if (dryRun) return
    fs.mkdirSync(path.dirname(targetPath), { recursive: true })
    fs.writeFileSync(targetPath, content, 'utf8')
  }

  for (const item of plan.direct) {
    writeFile(item.absPath, item.content)
    created.push(item.relPath)
  }

  for (const item of plan.conflicts) {
    if (item.identical) {
      unchanged.push(item.relPath)
      continue
    }
    if (onConflict === 'pending') {
      const pendingRel = path.join(PENDING_DIR_REL, item.relPath)
      const pendingAbs = path.join(rootDir, pendingRel)
      writeFile(pendingAbs, item.content)
      pending.push({
        target: item.relPath,
        incoming: pendingRel,
      })
    } else {
      skipped.push(item.relPath)
    }
  }

  return { created, unchanged, skipped, pending }
}

/**
 * Recursively list any remaining files inside `.agents/.sflanes-pending/`.
 */
export function listPendingFiles(rootDir) {
  const base = pendingDirOf(rootDir)
  if (!fs.existsSync(base)) return []
  const results = []
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(full)
      } else {
        results.push(path.relative(rootDir, full))
      }
    }
  }
  walk(base)
  return results.sort()
}
