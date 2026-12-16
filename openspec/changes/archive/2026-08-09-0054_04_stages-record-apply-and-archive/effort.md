opus.medium

The MODEL dial is opus: the change is cross-cutting (six documentation surfaces — `agents/ptp-apply.md`,
`commands/apply.md`, `commands/archive.md`, `commands/status.md`, `skills/ptp-full-apply/SKILL.md`,
`skills/ptp-archive-and-deploy/SKILL.md`, plus `skills/ptp-archive-force/SKILL.md`) and touches four spec
capabilities, one of them new. More importantly it is contract-sensitive: the edits sit next to the
`stages/code.json` six-condition code-review skip predicate, and the whole point of the slice is that the
new entries never leak into that predicate. Getting a sentence subtly wrong near a gate is exactly the
blast-radius signal that keeps the model dial at opus, and the slice is being applied while sibling slices
`0054_01`–`0054_05` edit adjacent text.

The EFFORT dial rounds down from `high` to `medium` per the round-down trigger: `tasks.md` names the exact
file, the exact section, the exact content to add, and a `rg`/`git diff` command whose output verifies
each step, so the implementer is transcribing decisions rather than making them. The design questions —
which component writes the apply record (the executor, because workflow scripts cannot do file I/O), when
the archive record is written (post-success, into the archived folder), the terminal-state vocabularies,
and the tolerant-read rule — are all settled in `design.md` and left open nowhere.

The round-down's "executional risk" exception does not apply: this slice adds no concurrency, no
invariant enforced in code, no auth or data migration. Every artifact it produces is prose and JSON shape,
and the one risk that matters — accidentally creating a gate on a lifecycle record — is caught by the
explicit non-deciding sweep in task 5 and the zero-hit greps in task 6.
