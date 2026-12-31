import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInit } from './commands/init.mjs'
import { runLanes } from './commands/lanes.mjs'
import { runDoctor } from './commands/doctor.mjs'
import { runUpgrade } from './commands/upgrade.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PKG = JSON.parse(fs.readFileSync(path.join(HERE, '..', 'package.json'), 'utf8'))

export function parseArgs(argv) {
  const positional = []
  const flags = {}
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i]
    if (token === '--') {
      positional.push(...argv.slice(i + 1))
      break
    }
    if (token.startsWith('--')) {
      const eq = token.indexOf('=')
      if (eq !== -1) {
        flags[token.slice(2, eq)] = token.slice(eq + 1)
      } else {
        const key = token.slice(2)
        const next = argv[i + 1]
        if (next !== undefined && !next.startsWith('-')) {
          flags[key] = next
          i++
        } else {
          flags[key] = true
        }
      }
    } else if (token.startsWith('-') && token.length > 1) {
      for (const ch of token.slice(1)) {
        flags[ch] = true
      }
    } else {
      positional.push(token)
    }
  }
  return { positional, flags }
}

function printHelp() {
  console.log(`Lane-Driven Development CLI (lane-driven v${PKG.version})

Usage:
  lane <command> [options]

Commands:
  init         Initialize LDD protocol & editor entry points in the current repo
  ls           Show all active Git worktree lanes (parent branch, status, ahead/behind, dirty)
               Aliases: list, lanes
  open <name>  Launch the configured review command inside the matched worktree
  doctor       Check protocol health (entry pointers, pending merges, parent-branch configs)
  upgrade      Generate updated protocol files safely (never overwrites existing non-empty files)

Common Options:
  -y, --yes                   Non-interactive mode (auto-enabled when stdin is not a TTY)
  --lang <en|zh>              Protocol language (default: en)
  --branch <name>             Integration branch name (auto-detected if omitted)
  --modules <a,b,c>           Modules: worktree-lanes,batch-tags,spec-driven,arch-guardrails,ideas-log,review-gate
  --editors <a,b,c>           Editors: cursor,claude,codex,copilot,windsurf,gemini
  --tag-style <plain|emoji>   Batch tag style (default: plain)
  --review <cmd>              Command launched by \`lane open <name>\`
  --on-conflict <pending|skip> How to handle existing non-empty files (default: pending)
  --dry-run                   Preview file plan without writing anything
  --json                      Machine-readable JSON output (Agent-friendly)
  -v, --version               Print version
  -h, --help                  Show this help
`)
}

export async function runCli(argv) {
  const { positional, flags } = parseArgs(argv)
  if (flags.v || flags.version) {
    console.log(PKG.version)
    return
  }
  const cmd = positional[0]
  if (!cmd || flags.h || flags.help || cmd === 'help') {
    printHelp()
    return
  }

  const cwd = typeof flags.cwd === 'string' ? path.resolve(flags.cwd) : process.cwd()
  const rest = positional.slice(1)

  if (cmd === 'init') {
    await runInit({ cwd, flags })
  } else if (cmd === 'ls' || cmd === 'list' || cmd === 'lanes' || cmd === 'review') {
    await runLanes({ cwd, args: rest, flags })
  } else if (cmd === 'open') {
    await runLanes({ cwd, args: ['open', ...rest], flags })
  } else if (cmd === 'doctor') {
    await runDoctor({ cwd, flags })
  } else if (cmd === 'upgrade') {
    await runUpgrade({ cwd, flags })
  } else {
    console.error(`Unknown command: ${cmd}\nRun \`lane --help\` for usage.`)
    process.exit(1)
  }
}
