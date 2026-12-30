## Pre-Delivery Review Gate

- For new features or significant behavioral changes, run an independent code review in addition to self-review (via an external review CLI, a dedicated review subagent, or a team review script).
- Review focus: edge cases and error paths, unintended out-of-scope edits, alignment with public contracts / SPECs, and test coverage on real risk paths.
- If no independent review tool is available in the current environment, perform a structured self-review against the checklist above and explicitly report the limitation—never claim an independent review was run when it was not.
