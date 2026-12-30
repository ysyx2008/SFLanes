import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { PENDING_DIR_REL, applyWrites, listPendingFiles, planWrites } from '../src/fs-safe.mjs'

function makeTmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'sflanes-fs-'))
}

test('writes missing and whitespace-only files directly without creating pending', () => {
  const dir = makeTmpDir()
  fs.writeFileSync(path.join(dir, 'CLAUDE.md'), '   \n\t\n', 'utf8')

  const plan = planWrites(dir, [
    { relPath: 'AGENTS.md', content: '# Protocol\n' },
    { relPath: 'CLAUDE.md', content: '@AGENTS.md\n' },
  ])
  assert.equal(plan.direct.length, 2)
  assert.equal(plan.conflicts.length, 0)

  const res = applyWrites(dir, plan, { onConflict: 'pending' })
  assert.deepEqual(res.created, ['AGENTS.md', 'CLAUDE.md'])
  assert.equal(res.pending.length, 0)
  assert.equal(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8'), '# Protocol\n')
  assert.equal(fs.readFileSync(path.join(dir, 'CLAUDE.md'), 'utf8'), '@AGENTS.md\n')
})

test('never overwrites existing non-empty files; stages incoming into .agents/.sflanes-pending/', () => {
  const dir = makeTmpDir()
  const original = '# My Custom Project Rules\nKeep everything intact.\n'
  fs.writeFileSync(path.join(dir, 'AGENTS.md'), original, 'utf8')

  const plan = planWrites(dir, [
    { relPath: 'AGENTS.md', content: '# SFLanes Incoming\n' },
    { relPath: 'CLAUDE.md', content: '@AGENTS.md\n' },
  ])
  assert.equal(plan.direct.length, 1)
  assert.equal(plan.conflicts.length, 1)
  assert.equal(plan.conflicts[0].identical, false)

  const res = applyWrites(dir, plan, { onConflict: 'pending' })
  assert.deepEqual(res.created, ['CLAUDE.md'])
  assert.equal(res.pending.length, 1)
  assert.equal(res.pending[0].target, 'AGENTS.md')
  assert.equal(res.pending[0].incoming, path.join(PENDING_DIR_REL, 'AGENTS.md'))

  // Original file must remain byte-for-byte untouched
  assert.equal(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8'), original)
  // Incoming file must be written in pending directory
  assert.equal(
    fs.readFileSync(path.join(dir, PENDING_DIR_REL, 'AGENTS.md'), 'utf8'),
    '# SFLanes Incoming\n',
  )
  assert.deepEqual(listPendingFiles(dir), [path.join(PENDING_DIR_REL, 'AGENTS.md')])
})

test('respects skip strategy and dry-run mode', () => {
  const dir = makeTmpDir()
  fs.writeFileSync(path.join(dir, 'AGENTS.md'), 'existing\n', 'utf8')

  const plan = planWrites(dir, [
    { relPath: 'AGENTS.md', content: 'incoming\n' },
    { relPath: 'CLAUDE.md', content: 'pointer\n' },
  ])

  const dryRes = applyWrites(dir, plan, { onConflict: 'pending', dryRun: true })
  assert.deepEqual(dryRes.created, ['CLAUDE.md'])
  assert.equal(dryRes.pending.length, 1)
  assert.equal(fs.existsSync(path.join(dir, 'CLAUDE.md')), false)
  assert.equal(fs.existsSync(path.join(dir, PENDING_DIR_REL)), false)

  const skipRes = applyWrites(dir, plan, { onConflict: 'skip' })
  assert.deepEqual(skipRes.skipped, ['AGENTS.md'])
  assert.equal(fs.existsSync(path.join(dir, PENDING_DIR_REL)), false)
  assert.equal(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8'), 'existing\n')
})
