## Architectural Guardrails (Preventing Entropy in Large Repos)

Large codebases rarely rot from one bad commit—they rot from dozens of "reasonable-looking" local shortcuts. Enforce four escalating lines of defense:

1. **No Hardcoded Dispatch & No Parallel Classification Maps**:
   - Never add concrete-name or keyword-matching `if / switch` branches inside abstract base classes, orchestrators, or cross-cutting layers.
   - Never create parallel lookup tables across files (e.g. copy-pasted `SUPPORTED_X` / `SAFE_X` Sets or Maps); always reuse the single authoritative type or metadata definition.
2. **Keep Abstract Layers Blind to Concrete Implementations (Metadata / Interface Driven)**:
   - Abstract layers make decisions strictly from interfaces or declarative metadata—never by naming concrete subclasses, plugins, or tools.
   - When new behavior is needed, **extend the metadata schema or interface** instead of leaking a special case into the base layer.
3. **Module-Level `AGENTS.md` (Push Local Rules Down to Subsystems)**:
   - Keep root `AGENTS.md` lean. Place subsystem-specific boundaries in `<module>/AGENTS.md` containing: **the rule, why it exists, past lessons learned, and concise ❌ Don't / ✅ Do code examples**.
   - Wire path-scoped thin pointers where supported (e.g. Cursor `.cursor/rules/*.mdc` with `globs`), and reference them from root `AGENTS.md` so every other tool loads them on demand.
4. **Mechanical Guardrail Tests (Enforce via CI, Not Memory)**:
   - Back critical boundaries with a lightweight automated test (e.g. asserting abstract-layer source files never reference concrete implementation names or forbidden cross-layer imports).
   - If a genuine compatibility exception is unavoidable, record it in an explicit, documented allowlist inside the test—never silently bypass the boundary.
