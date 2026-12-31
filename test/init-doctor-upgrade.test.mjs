import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const BIN = path.resolve(HERE, '..', 'bin', 'sfl.mjs')

function runSfl(args, cwd) {
  return execFileSync(process.execPath, [BIN, ...args], {
    cwd,
    encoding: 'utf8',
  })
}

function makeTmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'sflanes-cli-'))
}

test('init creates clean Chinese protocol + editor pointers and passes doctor', () => {
  const dir = makeTmpDir()
  const out = runSfl(
    [
      'init',
      '--yes',
      '--lang', 'zh',
      '--branch', 'develop',
      '--modules', 'worktree-lanes,batch-tags,spec-driven,arch-guardrails,ideas-log,review-gate',
      '--editors', 'cursor,claude,codex,copilot',
      '--tag-style', 'emoji',
      '--json',
    ],
    dir,
  )
  const payload = JSON.parse(out)
  assert.equal(payload.pending.length, 0)
  assert.ok(payload.created.includes('AGENTS.md'))
  assert.ok(payload.created.includes('CLAUDE.md'))
  assert.ok(payload.created.includes(path.join('.cursor', 'rules', 'sflanes.mdc')))
  assert.ok(payload.created.includes(path.join('.github', 'copilot-instructions.md')))
  assert.ok(payload.created.includes(path.join('docs', 'ideas.md')))

  const agents = fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8')
  assert.match(agents, /集成分支为 `develop`/)
  assert.match(agents, /🟡开始\//)
  assert.match(agents, /架构护栏/)
  assert.match(agents, /Spec-First/)
  assert.doesNotMatch(agents, /<!-- sflanes:start -->/)

  const docOut = runSfl(['doctor', '--json'], dir)
  const doc = JSON.parse(docOut)
  assert.equal(doc.ok, true)
})

test('init protects existing AGENTS.md, stages pending template, and doctor reports pending merge', () => {
  const dir = makeTmpDir()
  const existingContent = '# Existing Team Rules\nDo not touch.\n'
  fs.writeFileSync(path.join(dir, 'AGENTS.md'), existingContent, 'utf8')

  const out = runSfl(['init', '--yes', '--lang', 'en', '--json'], dir)
  const payload = JSON.parse(out)
  assert.equal(payload.pending.length, 1)
  assert.equal(payload.pending[0].target, 'AGENTS.md')
  assert.ok(payload.aiMergePrompt.includes('AGENTS.md'))
  assert.equal(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8'), existingContent)

  let doctorExitCode = 0
  let doctorStdout = ''
  try {
    doctorStdout = runSfl(['doctor', '--json'], dir)
  } catch (err) {
    doctorExitCode = err.status
    doctorStdout = err.stdout
  }
  assert.equal(doctorExitCode, 1)
  const doc = JSON.parse(doctorStdout)
  assert.equal(doc.ok, false)
  assert.ok(doc.checks.some((c) => c.code === 'PENDING_MERGES'))

  // Simulate AI completing semantic merge and removing pending dir
  fs.rmSync(path.join(dir, '.agents', '.sflanes-pending'), { recursive: true, force: true })
  const cleanDoc = JSON.parse(runSfl(['doctor', '--json'], dir))
  assert.equal(cleanDoc.ok, true)
})

test('upgrade stages diffs into pending without modifying customized AGENTS.md', () => {
  const dir = makeTmpDir()
  runSfl(['init', '--yes', '--lang', 'en', '--json'], dir)
  fs.appendFileSync(path.join(dir, 'AGENTS.md'), '\n## Custom Team Section\n', 'utf8')

  const up = JSON.parse(runSfl(['upgrade', '--yes', '--json'], dir))
  assert.equal(up.pending.length, 1)
  assert.equal(up.pending[0].target, 'AGENTS.md')
  assert.match(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8'), /Custom Team Section/)
})
