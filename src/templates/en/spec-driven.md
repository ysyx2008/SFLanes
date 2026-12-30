## SPEC-Driven Development

- Each module's `SPEC.md` / `*_SPEC.md` records user-confirmed requirements, trade-offs, and behavioral commitments. Priority order: **Design Goals** (problem solved, success criteria, key trade-offs, explicit non-goals) > **External Behavior Contract** (observable behavior, invariants, edge cases).
- Write in plain language that a user can verify against: **never reverse-engineer requirements from code, and never include internal class names, function steps, or file inventories**. Public APIs, config keys, protocol fields, and error codes belong to the external contract and may be named precisely with compatibility notes.
- Read the relevant SPEC before editing. When a change introduces product trade-offs, interaction changes, or external contract changes, align and update the SPEC (or create one if missing) in the same commit; routine internal refactors do not require mechanical updates.
- Mark unaligned items as `TBD (needs alignment)`—never fabricate goals.
- Place larger implementation proposals in `docs/plans/YYYY-MM-DD-<topic>-design.md` (dated at top). Once completed, prefix the filename with `done-` and distill lasting trade-offs into the relevant SPEC; mark paused plans as `Paused`. Historical plans are reference only and never override current SPECs.
