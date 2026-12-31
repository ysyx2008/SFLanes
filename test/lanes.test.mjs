import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { collectLanes } from '../src/commands/lanes.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const BIN = path.resolve(HERE, '..', 'bin', 'sfl.mjs')

function git(cwd, args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
}

function runSfl(args, cwd) {
  return execFileSync(process.execPath, [BIN, ...args], {
    cwd,
    encoding: 'utf8',
  })
}

test('lanes lists active worktrees with explicit parent branch, ahead count, dirty count, and status note', () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'sflanes-wt-'))
  const repo = path.join(base, 'repo')
  const wtPath = path.join(base, 'wt-feat-auth')
  fs.mkdirSync(repo, { recursive: true })

  git(repo, ['init', '-b', 'develop'])
  git(repo, ['config', 'user.email', 'test@example.com'])
  git(repo, ['config', 'user.name', 'Test User'])
  fs.writeFileSync(path.join(repo, 'README.md'), '# Demo\n', 'utf8')
  git(repo, ['add', 'README.md'])
  git(repo, ['commit', '-m', 'chore: initial commit'])

  // Initialize SFLanes
  runSfl(['init', '--yes', '--lang', 'zh', '--branch', 'develop', '--json'], repo)
  git(repo, ['add', '.'])
  git(repo, ['commit', '-m', 'chore: init sflanes'])

  // Open a worktree lane with explicit parent & description
  git(repo, ['worktree', 'add', '-b', 'feat/auth', wtPath, 'develop'])
  git(repo, ['config', '--local', 'branch.feat/auth.sflanes-parent', 'develop'])
  git(repo, ['config', '--local', 'branch.feat/auth.description', '状态：等你验，验过说「合」'])

  // Make 1 commit + 1 dirty file in the lane
  fs.writeFileSync(path.join(wtPath, 'auth.txt'), 'ok\n', 'utf8')
  git(wtPath, ['add', 'auth.txt'])
  git(wtPath, ['commit', '-m', 'feat: add auth'])
  fs.writeFileSync(path.join(wtPath, 'scratch.txt'), 'wip\n', 'utf8')

  const data = JSON.parse(runSfl(['lanes', '--json'], repo))
  assert.equal(data.lanes.length, 1)
  const lane = data.lanes[0]
  assert.equal(lane.branch, 'feat/auth')
  assert.equal(lane.parentBranch, 'develop')
  assert.equal(lane.baseExists, true)
  assert.equal(lane.ahead, 1)
  assert.equal(lane.behind, 0)
  assert.equal(lane.dirty, 1)
  assert.equal(lane.description, '状态：等你验，验过说「合」')

  // Verify human-readable output works cleanly too (and deduplicates leading `状态：`)
  const pretty = runSfl(['lanes'], repo)
  assert.match(pretty, /feat\/auth/)
  assert.match(pretty, /状态：等你验，验过说「合」/)
  assert.doesNotMatch(pretty, /状态：状态：/)
  assert.match(pretty, /父分支：develop/)
  assert.match(pretty, /领先 develop 1 个提交/)
  assert.match(pretty, /1 处未提交改动/)

  // Verify doctor catches dangling parent branch
  git(repo, ['config', '--local', 'branch.feat/auth.sflanes-parent', 'deleted-parent'])
  let exitCode = 0
  let docOut = ''
  try {
    docOut = runSfl(['doctor', '--json'], repo)
  } catch (err) {
    exitCode = err.status
    docOut = err.stdout
  }
  assert.equal(exitCode, 1)
  const doc = JSON.parse(docOut)
  assert.ok(doc.checks.some((c) => c.code === 'DANGLING_PARENT'))
})

test('lanes falls back to PR base branch when local parent config is missing and caches it locally', () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'sflanes-pr-'))
  const repo = path.join(base, 'repo')
  const wtChild = path.join(base, 'wt-child')
  fs.mkdirSync(repo, { recursive: true })

  git(repo, ['init', '-b', 'develop'])
  git(repo, ['config', 'user.email', 'test@example.com'])
  git(repo, ['config', 'user.name', 'Test User'])
  fs.writeFileSync(path.join(repo, 'README.md'), '# Demo\n', 'utf8')
  git(repo, ['add', 'README.md'])
  git(repo, ['commit', '-m', 'chore: init'])

  // Create a parent feature branch and a child worktree WITHOUT local parent config
  git(repo, ['branch', 'feat/parent-epic'])
  git(repo, ['worktree', 'add', '-b', 'feat/child-task', wtChild, 'feat/parent-epic'])

  let lookupCalls = 0
  const fakeLookup = (_dir, branch) => {
    lookupCalls++
    return branch === 'feat/child-task' ? 'feat/parent-epic' : null
  }

  // First call: misses local config -> resolves from PR base -> caches locally
  const first = collectLanes(repo, { prFallback: true, lookupPrBase: fakeLookup })
  assert.equal(lookupCalls, 1)
  assert.equal(first.lanes[0].parentBranch, 'feat/parent-epic')
  assert.equal(first.lanes[0].parentSource, 'pr-cached')
  assert.equal(
    git(repo, ['config', '--local', 'branch.feat/child-task.sflanes-parent']),
    'feat/parent-epic',
  )

  // Second call: reads directly from local cache without querying PR again
  const second = collectLanes(repo, { prFallback: true, lookupPrBase: fakeLookup })
  assert.equal(lookupCalls, 1)
  assert.equal(second.lanes[0].parentBranch, 'feat/parent-epic')
  assert.equal(second.lanes[0].parentSource, 'local')
})

