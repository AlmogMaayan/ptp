## Decisions

**One owner for the write rules.**  `skills/ptp-run-at-model/references/authoring-run-records.md` holds both record shapes, who writes, when, who does not, and the notices.  Writers add one line that links to it.  The `dispatch` rules stay in `dispatch-record.md` in the same folder, which `0113_04_stage-record-run-model` adds.  The atomic write stays with `skills/ptp-review-loop/SKILL.md`.  The new file links to both.

One example record; `plan-run` differs only in `kind`:

```json
{
  "kind": "brainstorm-run",
  "terminalState": "completed",
  "timestamp": "2026-12-23T09:15:00Z",
  "dispatch": { "model": "opus", "effort": "high" }
}
```

**The author writes, not the skill and not the outer session.**  The run that saves `brainstorm.md` saves the record next.  `ptp-brainstorming` still writes exactly one file.  A plan run that also brainstormed therefore writes two records, both with its own values.

**Copying is not authoring.**  A plan run that copies a general brainstorm saves no record.  If it then replaces a shallow copy with its own text, it is the author and saves one.

**"Last" for a plan run.**  The order is: artifacts, validation, `effort.md`, linter, `plan-run.json`, report.  Linter findings do not block the record.  A keyed budget overrun either gets trimmed, and validation then passes again on the trimmed text, or ends in `NEEDS SPLIT`, which writes none.

A failed run or `NEEDS SPLIT` leaves an older `plan-run.json` in place.  Nothing reads it to decide.

**Members need no text of their own.**  A `/ptp:brainstorm-decompose` member runs the steps of `/ptp:brainstorm`, and a `/ptp:plan-multiple` member those of `/ptp:plan`.  Each saves its records in its own story folder.  A cross-reference line that `/ptp:plan-multiple` adds to `proposal.md` after the join does not touch the record.

**A failed write changes nothing else.**  The run keeps its result.  An older record then stays as it was.

**Two record notices.**  A writer's report names a failed record write and a left-out `dispatch`, one line each.  A caller that sums up a writer's report passes them on.  Both reports of `/ptp:plan` step 6 gain them, `NEEDS SPLIT` included, because the first says "Report only".

A decompose run's return has no room for a notice, because any extra line makes it a refusal.  So after a fresh split, the outer session of `/ptp:brainstorm-decompose` checks the new capsule's record.  The final report names a missing record or a missing `dispatch`.  The check never stops the members.

**The container's "one write" now has two files.**  A capsule and its record come from the same beat-2 run, before any member starts.

**Until `0113_05_02_plan-multiple-run-records` lands,** `/ptp:plan-multiple` writes no record for its own capsule, and it deletes a split parent's `brainstorm-run.json` with the rest of `stages/`.  The record is then unknown, which the tolerant read already allows.

## Codex runs

A Codex main run has no Skill tool, so each writer's *Codex work-prompt delivery* paragraph must name the new reference file.  Its links are covered by the transitive-closure rule of `skills/ptp-skill-contract/SKILL.md`.
