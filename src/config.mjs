import fs from 'node:fs'
import path from 'node:path'

export const CONFIG_REL_PATH = path.join('.agents', 'sflanes.json')

export const AVAILABLE_MODULES = [
  'worktree-lanes',
  'batch-tags',
  'spec-driven',
  'arch-guardrails',
  'ideas-log',
  'review-gate',
]

export const DEFAULT_CONFIG = {
  schemaVersion: 1,
  lang: 'en',
  projectName: '',
  integrationBranch: 'main',
  parentConfigKey: 'sflanes-parent',
  modules: ['worktree-lanes', 'spec-driven', 'ideas-log'],
  editors: ['cursor', 'claude', 'codex'],
  tagStyle: 'plain', // 'plain' | 'emoji'
  reviewCommand: '',
  reviewCliCommand: '',
}

export function configPathOf(rootDir) {
  return path.join(rootDir, CONFIG_REL_PATH)
}

export function readConfig(rootDir) {
  const filePath = configPathOf(rootDir)
  if (!fs.existsSync(filePath)) return null
  const raw = fs.readFileSync(filePath, 'utf8')
  const parsed = JSON.parse(raw)
  return {
    ...DEFAULT_CONFIG,
    ...parsed,
    modules: Array.isArray(parsed.modules) ? parsed.modules : DEFAULT_CONFIG.modules,
    editors: Array.isArray(parsed.editors) ? parsed.editors : DEFAULT_CONFIG.editors,
  }
}

export function writeConfig(rootDir, config, { dryRun = false } = {}) {
  const filePath = configPathOf(rootDir)
  const content = JSON.stringify(config, null, 2) + '\n'
  if (dryRun) return { path: filePath, action: fs.existsSync(filePath) ? 'update' : 'create' }
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  const existed = fs.existsSync(filePath)
  fs.writeFileSync(filePath, content, 'utf8')
  return { path: filePath, action: existed ? 'update' : 'create' }
}
