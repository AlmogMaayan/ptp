opus.medium

Nine edit tasks across three prose contracts (`ptp-backlog`, `ptp-github-projects-mcp`, `ptp-config`),
one command file, and four spec-delta capabilities. **Opus** on contract subtlety rather than volume: the
change splits the single value the readiness predicate is built on, so the implementer must apply an
asymmetric rename (`pending` → `ready` only where `pending` meant *runnable*, never `backlog`) across a
transition table, three guards, a disposition table, a combining table, and a repair rule — while
appending rows without renumbering the eight that a dozen citations in files this slice may not touch
depend on, and while preserving an ownership split that keeps the default table out of the transport
skill even though every file involved reads as if it could hold it.

**medium**, not `high`, because the **round-down trigger fires**. `design.md` §§1–8 carries the exact
replacement text for every rule that changes shape — the enum sentence, the seven-row default table, the
recommended-layout paragraph, the ready-set predicate with its `backlog` exclusion, the full ten-row
transition table, the `in-review` note verbatim, the repair rule's permitted destinations, and the
per-file configuration widenings — and `tasks.md` names, per task, the file, the section, the concrete
substring to replace, and an `rg` verification, plus a `git diff --name-only` scope check. Nothing is left
for the implementer to decide; they are transcribing decisions rather than making them. The residual risk
is executional (a `pending` renamed to `backlog` instead of `ready`, a row number drifting, a `Todo`
surviving in a table cell), which the per-task greps and the six final checks are built to catch. `high`
is one step above where the trigger lands: there is no concurrency, no security surface, no code, no data
migration performed by this slice, and the store itself is untouched.
