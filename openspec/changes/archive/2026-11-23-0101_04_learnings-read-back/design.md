## Contracts taken from earlier slices

Mode, paths, fallback and same-file detection come from 0101_01's `scripts/ptp-learn.js`, unrestated.

The lesson format is `ptp-learn`'s *Lessons use one append-only Markdown format* (0101_02).  All knowledge of it sits in one function, `parseLessons(text)`, returning `{ id, date, source, origin, projectSpecific, insight }` objects.  A lesson starts at a line `LESSON_HEADING_RE` matches, the pattern 0101_02 exports from `scripts/ptp-learn.js`; this slice declares no pattern of its own, so the size line and this listing count the same headings.  `id` is the heading text after `## Lesson `.  `date`, `source` and `origin` come from the `- date:`, `- source:` and `- origin:` field lines.  `projectSpecific` is true only when the `- scope:` field line reads `project-specific`; `origin` and `scope` exist on the user copy only.  `insight` comes from the `### Insight` block, each `> ` or `>` prefix stripped and its lines joined by single spaces.

## Decisions

**The script prints the whole part (j) block.**  The operation runs as `node scripts/ptp-learn.js --list-insights [--workspace <root>]`; a caller that resolved no workspace root omits `--workspace`.  `--list-insights` with another operation or `--self-test` is a usage error.  It was the last reserved flag, so the `usage-reserved-operation` self-test case is removed; `usage-unknown-arg` still covers unknown flags.  It resolves the mode first.  Under `off` or `learn-only` it stops and prints nothing.  It also prints nothing when no insight survives the merge.  So a caller needs no mode logic: empty output means "supply no part".  Rejected: JSON output that each caller turns into prose, because that is the same transform written six times.

**Merge order.**  Project lessons come first, in file order, labelled `project`.  User lessons follow, in file order, labelled `user`, except a user lesson whose id matches a project lesson.  That pair is one lesson written twice, so the project copy is kept.  When both paths are the same file, it is read once and every lesson is labelled `shared`.  There is no cap and no relevance filter.

**Conflict between different lessons.**  A script cannot judge that two insights disagree, so that rule sits in part (j).

**Forgiving reads.**  CRLF is normalized before parsing.  A missing file adds nothing.  An unreadable file adds nothing and writes one warning to stderr.  A lesson with no `Insight` block is skipped.  Each case exits 0.

**Block shape.**  The reference file `skills/ptp-run-at-model/references/learnings-readback.md` owns the text.  The script embodies it, and where they disagree the reference wins.  The block is:

- the header `Learned insights — <mode>`;
- one line per lesson, `- [<label>] <id> · <source> · <date>: <insight>`, with `· origin <tag>` and `· project-specific` added when present;
- four shared rules: use an insight only at a choice it covers (an assumption, an open question, or a default the run would pick itself); follow the project insight when a project and a user insight disagree; an insight is a preference, never evidence, so facts still cite code the run read; ask the user nothing about an insight;
- one mode rule.  `learn-and-suggest`: keep the run's own default and write `Suggested by learned insight <id>: <what it would change>` beside it, without applying it.  `learn-and-use`: adopt the insight as the default and mark it `Assumed from learned insight <id>`.

The self-test asserts that every rule and mode line the script emits occurs verbatim in the reference file.

## Caller protocol

Each caller runs the listing in its outer session, after its branch guard and id allocation and right before its `ptp-run-at-model` call.  It passes the output verbatim as part (j) when non-empty.

Part (j) goes in both branches.  Under `main=codex` it is inline in `$WORK_PROMPT`, which must be self-contained (skills/ptp-run-at-model/SKILL.md:568).

A non-zero exit never stops the command.  The caller omits part (j) and prints the single line `learned insights omitted: <reason>`, as the scout pre-step does (skills/ptp-run-at-model/references/scout-prestep.md:25).

A multi-run caller runs the listing once.  `/ptp:brainstorm-decompose` beat 3 hands the same block to every member, under both `roles.main` values.  Unlike part (f), no member write makes it stale, because members never write learnings.  `ptp-brainstorm-full` passes it to Phase A only.

The listing is taken before the main run.  A lesson that `/ptp:prompt-fix` records in the same turn is read back from the next turn on.  `/ptp:prompt-fix`'s first-request fallback still receives part (j), because read-back does not depend on recording.

## Deltas over earlier slices' requirements

A `MODIFIED` block replaces a requirement wholesale, so each one here restates the text earlier slices leave and is archived after them.  The `ptp-learn` block restates *The learnings resolver script* after 0101_02 and 0101_03, every operation implemented and none reserved.  The `ptp-prompt-draft` block takes 0101_02's *Both commands run their restatement through ptp-run-at-model* verbatim and adds only the read-back paragraph and scenario; task 1.1 re-checks that at apply time.
