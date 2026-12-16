opus.high

Every task here is prose editing — no executable code, no schema, no migration — and `design.md` §4
supplies a per-file edit plan. By raw shape that reads like a Sonnet job. Three signals push it up.

First, **breadth with an invariant**. Ten verdict/gate files (two one-shot commands, two review
skills, four Codex commands, two archive gates) each receive a variant of the same threshold
paragraph — plus an eleventh, `skills/ptp/SKILL.md`, taking one-line reference edits only — and every
one of the ten rewordings must independently preserve the same property: at the default
`review.minSeverity = low` the new sentence must yield **byte-identical** behavior to the sentence it
replaces. A single sloppy paraphrase — writing "any finding at or above the threshold warns" instead
of "any actionable High warns" — silently converts every Low nit into a `WARN` and breaks the epic's
backwards-compatibility premise. That is exactly the rejected Option B, and it is an easy thing to
drift into while rephrasing ten times.

Second, **the edited gate is a refusal**. Tasks 5.1 and 5.2 touch the archive gate — the thing that
stops a change with unresolved findings from being archived and, via `/ptp:archive-and-deploy`,
deployed. The edit must loosen exactly one of three gates (review-clean) and leave tasks-complete and
`openspec validate --strict` provably absolute, in prose whose surrounding paragraphs describe all
three together. Getting that wrong is a silent safety regression, not a visible bug.

Third, **scope discipline against three concurrently-planned siblings**. `0040_01`, `0040_02`, and
`0040_03` are editing adjacent files in the same repo at the same time. `commands/review.md` sits
beside `commands/review-loop.md`; `skills/ptp-review-prd/SKILL.md` beside
`skills/ptp-review-prd-full/SKILL.md`; `commands/codex-review-prd.md` beside
`commands/codex-review-prd-loop.md`. The implementer must resist the very natural pull to "also fix"
the neighboring file, which is why task 6.1 is a standing negative-grep gate. That is judgment
applied continuously, not a checklist item.

Effort `high` rather than `xhigh`: the reasoning per task is real but local and bounded — there is no
concurrency, no state machine, and no invariant that spans tasks beyond the default-equivalence
property, which task 8.1 checks mechanically at the end. Model `opus` rather than `sonnet` because
the change is cross-cutting across ten files and two spec capabilities and edits a safety gate, and
because — unlike comparable prose changes in this repo that were scoped to `sonnet` — the plan gives
a per-file *instruction*, not the exact final text, so each edit still requires composition.
