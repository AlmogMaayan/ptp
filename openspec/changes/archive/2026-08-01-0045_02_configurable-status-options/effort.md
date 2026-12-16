opus.medium

Eight tasks across four prose contracts (`ptp-github-projects-mcp`, `ptp-backlog`, `ptp-backlog-write`,
`ptp-config`), two command files, the README, and four spec-delta capabilities. **Opus** on blast radius
and contract subtlety: the change adds a fourth `backlog.*` key with a two-level-deep member path, a new
unactionable-configuration ground that must slot into the step-0 gate ahead of the preflight, the first
explicit statement of *which* board option a `status` commit writes, and a refusal whose placement before
W1 is load-bearing — a commit-time placement would manufacture an unrepairable orphan out of a config
typo. It also lands on a contract `0045_01` has rewritten but not yet applied, so the implementer must
keep an ownership split intact (the default table stays in `ptp-backlog`, never in the transport skill)
across files that all read as if they could hold it.

**medium**, not `high`, because the **round-down trigger fires**. `design.md` §§1–9 carries the exact
replacement text for every rule that changes shape — the amended depth sentence, the resolution
pseudocode, the resolved-table definition, the collision rule with its three refinements, the
four-situation table's two edited cells, the selection rule, the refusal with its justification, and the
registry entry — and `tasks.md` names, per task, the file, the section, the concrete edit, and a `rg`
verification. Nothing is left for the implementer to decide; they are transcribing decisions rather than
making them, which is precisely the condition the trigger describes. The residual risk is executional
(a citation drifting into a restatement, a bound dropped from the advisory), which the per-task verify
greps and the eight final checks are built to catch. `xhigh` is not warranted and `high` is one step
above where the trigger lands: there is no concurrency, no security surface, no data migration, the
change is non-breaking with the built-in table kept verbatim as the default, and the store itself is
untouched.
