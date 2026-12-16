opus.high

Documentation/protocol change (no executable code), but high-judgment and cross-cutting. The hardest
task edits the shared `skills/ptp-review-loop/SKILL.md` in many places (inputs, preconditions, dispatch,
fix, verify, stable key, terminal next-command, marker location, hard rules) to add a first-class
`kind = prd` without disturbing `code`/`artifact`/`brainstorm`, plus a MODIFIED `review-loop` spec delta
that must restate two requirements faithfully. The new epic-scoped marker path
(`openspec/prds/reviews/<epic>-<slug>.json`) must stay consistent across the skill, three new command
files, and the spec — a subtle, easy-to-get-inconsistent surface. Opus for the cross-cutting consistency
judgment; high effort for the interacting constraints and the no-`openspec validate` divergence that must
be reflected everywhere. Not xhigh — no concurrency, security, or data-integrity risk.
