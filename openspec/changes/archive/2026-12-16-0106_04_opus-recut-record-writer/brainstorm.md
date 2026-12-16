## Decision

The opus trigger pass writes `stages/opus-recut.json` itself, in one batch, as its last act when it ends or STOPs (`skills/ptp-full/references/opus-recut.md:5`, `:22`, `:26`).

The whole writer contract goes into a new `## Record` section of `opus-recut.md`, because that file loads exactly when the pass runs (`opus-recut.md:1`) and reference bodies are not word-capped (`scripts/check-prompt-budgets.js:337`).

The batch walks the slices the pass walked, maps each outcome to one `terminalState`, and writes only into slice folders that already exist (`commands/plan-multiple.md:40`).

Each write uses the shared temp-then-rename protocol (`skills/ptp-review-loop/SKILL.md:392-401`), and a re-run overwrites (`openspec/specs/stage-records/spec.md:28-31`).

The outcome mapping is fixed here.

- A split gives `split` to every surviving descendant, naming the original opus parent.  A kept child (rated `opus` or `RED`) gets the same `split` record, with the kept line's reason.
- A cheap-check decline gives `declined`.  This includes a missing or unparseable line 1, because Phase B applies that slice at `opus.high` (`skills/ptp-full/SKILL.md:258`), so "not needed" would be false.
- A slice whose line 1 parses as `sonnet` or `haiku` gives `not-needed`.
- A fallback gives `fallback`.  The implementation-already-started STOP and an unchanged refused, failed or `needs-human-action` run give `failed`.
- After a listing-change STOP the failing slice gets `failed` if its folder still exists.  A folder that the failed attempt created gets nothing.

## Alternatives

- **Write each record as soon as its slice is decided** — rejected.  The record would land between a later slice's two listings and count as a change that STOPs the run (`opus-recut.md:26`).  A split lineage has also not settled until its `NEEDS SPLIT` children are re-cut (`opus-recut.md:20`).
- **Let `/ptp:plan-multiple` write the record** — rejected.  A decline never reaches it (`opus-recut.md:9-15`).
- **Put the writer requirement in `stage-records`** — rejected.  0106_02 is changing that spec at the same time, so a second requirement there risks a name collision at archive.  The writer belongs with the pass in `full-plan`.

## Assumptions

- The field names come from 0106_02's stage-records delta.  Its artifacts are being written now, so the apply step reads them once 0106_02 has been applied.
- 0106_01 also modifies the requirement "Phase A offers an explicitly opus-rated slice an optional re-cut" (`openspec/specs/full-plan/spec.md:637-684`).  A `MODIFIED` block replaces the whole requirement at archive.  So this slice's block must carry 0106_01's text for that requirement as well as its own, merged at apply time.
- `/ptp:backlog-run` and `/ptp:prompt-write-and-full` need no edit.  Both run the ptp-full skill, so they write the same records.
- `skills/ptp-full/SKILL.md` stays unchanged.  The pass that writes the records is the one that loads `opus-recut.md`.  After a step-1 STOP the pass never runs, so there are no records to write (`opus-recut.md:5`).
- A write failure is reported and changes no terminal state (`stage-records/spec.md:32`).  The batch then moves on to the next slice.
