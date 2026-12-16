opus.medium

The work is prose-only: two markdown command files (`commands/effort.md`, `commands/plan.md`), two
inserted table rows, one framing clause, one single-cell replacement, and one rule block written twice.
No code, no tests, no schema, no migration, no state, no concurrency, no security surface, no new
files. That caps the raw difficulty well below `high`.

It is not `sonnet` because of blast radius and precision-of-contract risk. The rubric being edited
decides the model and effort for every future `/ptp:apply` run in the repo, so a sloppy edit
mis-provisions every subsequent change rather than breaking one visible thing. The load-bearing
sentence is the precedence bullet: it must beat `commands/plan.md`'s round-up rule on the EFFORT dial
while leaving that rule intact on the MODEL dial, and a clause that drifts either way silently
reinstates the ratchet or converts it into a downward one. Two mirrored statements must also stay
consistent across files that different commands read.

It is not `opus.high` because every decision is already made and written down. `design.md` §2–§5 give
the exact before/after table, the verbatim trigger text with its four bounding bullets, the exact
insertion point for each edit, and a row-ordering rule; `tasks.md` names the file, the concrete edit,
and the verification for each step. The apply run is faithful transcription against an explicit map.
The real hazards are omission and over-reach, and tasks 5.7 and 5.8 catch both mechanically.

Self-referential note, worth calling out. This is exactly the case the proposed round-down trigger is
designed to cover — an opus trigger fires (broad blast radius, contract subtlety) while `tasks.md`
leaves no design judgment open — so the change recommends its own effort level using the very rule it
is proposing, before that rule exists in `commands/effort.md`. Two things make that defensible rather
than circular. First, today's `commands/effort.md` step 3 already carries the signal ("Already has a
detailed tasks.md with TDD steps written → effort can be lower"); the change makes that signal
normative, it does not invent it. Second, there is precedent: `0040_02` and `0040_03` both reached
`opus.medium` on identical reasoning by hand-override, and this change exists to remove the need for
that override. Under the unamended step-4 table alone this would land on `opus.high`; that gap between
what the table says and what the author would write by hand *is* the defect being fixed, and writing
`opus.high` here to respect a table this change argues is broken would be the less honest answer. The
executional-risk carve-out does not apply: nothing here is concurrency, invariants, security, or data
migration.
