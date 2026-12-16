sonnet.medium

The implementation is four additive prose edits to Markdown contract files — a registry entry plus
seven enumeration touch points in `skills/ptp-config/SKILL.md`, three touch points in
`commands/config.md`, one new resolution block in `skills/ptp-review-loop/SKILL.md`, and a README
subsection — with no code, no data migration, no concurrency, and no security or data-integrity
surface. Every edit has a directly adjacent template in the same file: `review.maxIterations` is the
resolver template, and five existing enum parameters are the registry/menu/error-table template, so
each task is closer to transcription-with-adaptation than to design. Design judgment was spent at
plan time (threshold-vs-allow-list, case-strictness, spec-capability placement) and is already
settled in `design.md`; nothing is left open for the implementer to decide.

Model is `sonnet` rather than `haiku` because the work is not purely mechanical in two respects.
First, the change must be **provably inert** — its whole point is that no review behavior moves — so
the implementer must resist the natural pull toward wiring the value into the convergence rule that
sits a few hundred lines away in the very file being edited, and must leave the four "zero open
findings at all severities" sentences untouched. Second, the eight enumeration touch points in
`ptp-config` are individually trivial but collectively easy to under-complete, and the config spec
makes any omission a spec violation rather than a cosmetic miss; catching that needs the grep-based
checks in task 9 to actually be run rather than eyeballed.

Effort is `medium` rather than `high` because no task involves interacting constraints or non-obvious
wiring — the ordering in `design.md` §5 is a convenience, not a correctness requirement, and any task
can be verified in isolation by grep or diff. It does not drop to `low` because the correctness
criterion is partly a **negative** one (a symbol must appear in exactly four files and nowhere else),
which the task text spells out but which still requires the implementer to run the negative check
instead of assuming it.
