# Prompt

## Understanding

### Goal

Make it impossible to skip ptp's Opus-to-Sonnet split step without anyone noticing.

The step is called the "opus re-cut".  It tries to split a slice rated for Opus into slices rated for Sonnet.

There are two changes: always report the step, and write its outcome to disk.

### Change 1: always report it

The ptp-full final report prints one line for every Opus-rated slice.

Each line says either "split into …" or "not split, because …".

The report also prints one summary line.

Today a declined slice prints nothing (skills/ptp-full/SKILL.md:303-304 and :215; skills/ptp-full/references/opus-recut.md:21).

### Change 2: write it to disk

Each checked slice gets a small record in its own `stages/` folder.

The file is `stages/opus-recut.json`.

It is written the same safe way as the other markers: write a temp file, then rename it, so the write is atomic (skills/ptp-review-loop/SKILL.md:392-401).

Today `stages/` holds only brainstorm, plan, code, apply and archive records (skills/ptp-review-loop/SKILL.md:299-302).

### Where it applies

The change applies to `/ptp:full`, `/ptp:full-plan`, `/ptp:backlog-run` and `/ptp:prompt-write-and-full`.

All four run the ptp-full skill.

Standalone `/ptp:plan-multiple` never runs the opus pass, so it records nothing.

### Decisions

These are the user's own defaults.

- Non-Opus slices are recorded too, as "not needed: already Sonnet". A missing record then means the step did not run.
- The report lists only Opus slices, plus the summary line.
- Plan review does not refuse to start when a record is missing. The report says "not checked".
- `/ptp:status` shows the record as a read-only note. Today it ignores unknown files in `stages/` (commands/status.md:146).
- Old `stages/` markers in a split parent are dropped with the parent. Today commands/plan-multiple.md:182 names only `brainstorm.md` and `analysis.md` as moved.
- The ptp-full outer session writes the record, because a decline never reaches `/ptp:plan-multiple`.
- A split deletes the parent folder (commands/plan-multiple.md:186). So the record goes into each child's `stages/` and names the parent.
- Declined, fallback and failed attempts are recorded in the slice's own folder, with the reason (xhigh, RED, cap, no brainstorm, no size signal, and so on).
- The record is written after the failure check's second file listing. Otherwise the new file counts as a change and stops the run (skills/ptp-full/references/opus-recut.md:26).
- The wording "leaves the folder untouched" (opus-recut.md:21) becomes "leaves the plan untouched".
- The record is information only and blocks nothing.
- A re-run overwrites the record, like the apply and archive records. The citation for that is skills/ptp-review-loop/SKILL.md:388-390 and openspec/specs/stage-records/spec.md:28-31. SKILL.md:309-312 only says those records are non-deciding.

### Open questions and their defaults

Each question below has a default.

The user let every default stand by running `/ptp:prompt-write` without correcting it.

1. **A sixth record kind.** The stage-records spec allows exactly five kinds (openspec/specs/stage-records/spec.md:55). Lines :16-18 require a kind, a closed terminalState vocabulary and a timestamp. commands/status.md:147 and :201 enumerate five. Default: add `opus-recut` as a sixth, non-deciding kind with its own closed vocabulary (for example split, declined, fallback, failed, not-needed), and update those enumerations.
2. **Where the report lines live.** The "Auto re-cut slices" report section renders only when a re-cut ran (skills/ptp-full/SKILL.md:286-288). Default: the new lines get an always-rendered home in both the plan-convergence STOP report and the ran-to-completion report.
3. **Fresh splits.** commands/plan-multiple.md:184 moves other files of a fresh split into the first child. Default: the drop rule covers both the re-cut path (:182) and the fresh path (:184).
4. **Slices created after the pass.** The pass runs once, before step 2 (opus-recut.md:5), so later slices are never checked. Default: no record, and the report says "not checked".
5. **Grandchildren.** A child that returns NEEDS SPLIT is replaced by grandchildren (opus-recut.md:20). Default: write once the split lineage settles, into every surviving descendant, naming the original Opus parent.
6. **Haiku and bad effort lines.** "Already Sonnet" does not cover haiku or a missing or malformed `effort.md` line 1 (opus-recut.md:10). Phase B applies a missing or unparseable line as opus.high (skills/ptp-full/SKILL.md:252). Default: separate reasons, and the missing or unparseable case gets a report line.
7. **Opus child of an Opus split.** Such a child is never offered for a re-cut (opus-recut.md:7). Default: record and report it as "not split: child of split parent X (kept)".
8. **Early stops.** This covers a step-1 STOP (opus-recut.md:5) and the "any other failure STOPs" rule (:22). Default: no records for unchecked slices, and the report says the re-cut did not run for them.
9. **Stale records.** Default: the record carries a timestamp and the `effort.md` line it saw. The report never trusts an old file.
10. **Snapshot safety.** Default: never write a record or a temp file between any file snapshot and its comparison.
11. **`/ptp:status` with no record.** Default: show "not checked". Note the apply-note precedent at commands/status.md:150, which shows nothing.
12. **Scope of "not checked".** "Report says not checked" means only the ptp-full report. commands/review-plan-full.md stays unchanged.
13. **Wording in plan-multiple.** The phrase "the folder stays untouched" at commands/plan-multiple.md:217-218 stays, because it is still true there.
14. **Prompt budgets.** scripts/check-prompt-budgets.js caps SKILL.md and reference files. The headroom of skills/ptp-full/SKILL.md is unmeasured. Default: prefer adding text to opus-recut.md.

### No conflict with existing rules

The code-review fingerprint already excludes every `stages/` path (skills/ptp-review-loop/references/code-marker-fingerprint.md:188-190).

The stage-records spec keeps `stages/` out of `openspec validate` and carries it through archive (openspec/specs/stage-records/spec.md:20-23).

So the new record conflicts with neither.

## Assumptions

These were filled in during `/ptp:prompt`, shown to the user, and not changed.

- "Backlog runs" means `/ptp:backlog-run` only. ptp-backlog-continue invokes no planning flow.
- Report lines come from the in-session outcome, not from re-reading the file. This follows the tally rule (skills/ptp-full/SKILL.md:281).
- Bump the plugin and marketplace versions (now 0.41.0) and add a README changelog row.

## Source

Captured via /ptp:prompt-write on 2026-12-16.
