opus.medium

`tasks.md` is seven tasks of prose edits across six Markdown files — no runtime code, no config key,
no concurrency, no data migration, no tests to design. The MODEL dial is nevertheless **opus**: the
edits land in two authoritative contract files (`commands/review-plan.md`,
`commands/codex-review-plan.md`) that six commands consume by reference (`/ptp:review-plan`,
`/ptp:review-plan-loop`, `/ptp:codex-review-plan-loop`, `/ptp:review-plan-full`, and through them
`/ptp:full-plan` and `/ptp:full`), and they must interlock cleanly with two concurrently-planned
sibling slices and with the closed-book Codex protocol whose `VERDICT:` byte shape and no-commands
guarantee must survive untouched. That is cross-cutting reach plus contract subtlety — the classic
opus triggers — and the round-down rule never lowers the model dial.

The EFFORT dial is **medium**: this is the `opus | medium` anchor row (broad reach and contract
subtlety, but `tasks.md` leaves no design judgment open). Every task names the exact file, the exact
clause to add, the exact wording obligations (executor test, illustrative-shapes disclaimer,
automated-test exception, `0053_01` reference, finding shape, fix/non-fix list), and a grep- or
`git diff`-based verification, with a final `## Verification` block mapping each success criterion
back to a command. The implementer transcribes decisions rather than making them. Per the rubric's
"not applied twice" clause the `opus | medium` row already reflects the round-down, so medium is
taken as written and not lowered again. The risk here is editorial precision, not execution hazard —
no concurrency, invariants, security, auth, or migration is involved — so nothing pushes the effort
back up to `high`.
