---
name: spec-management
description: Create or audit module SPEC.md files. Use when asked to write a SPEC, audit SPECs, or check for SPEC drift.
---

# SPEC Management Skill

Create `SPEC.md` files for modules or audit existing SPECs against current behavior.

## SPEC.md Template

```markdown
# <Module Name> SPEC

> Last verified: <YYYY-MM-DD>

## Responsibility
<1–2 sentences describing what this module owns externally>

## Design Goals
<!-- Most important: captured from user-confirmed decisions, never reverse-engineered from code -->
<!-- Group by topic: Problem / Success Criteria / Key Trade-offs / Explicit Non-goals -->

## Behavior Contract
<!-- Observable external behavior, invariants, and edge cases in plain language -->
```

## Core Rules

- **Acceptance test**: Every sentence should be understandable and verifiable by a human user.
- **No internal implementation**: Omit internal class names, function step lists, file inventories, and pseudocode. Public APIs, config keys, protocol fields, and error codes may be named precisely with compatibility notes.
- **Never fabricate goals**: Mark unaligned goals as `TBD (needs alignment)`.
- **Placement**: Use `<dir>/SPEC.md` for directory modules and `<NAME>_SPEC.md` beside single-file services.
