> Loaded from skills/ptp-full/SKILL.md when: Phase A runs the opus trigger pass between step 1 and step 2.

## The opus trigger

1. **When.**  The pass runs only when `plan.recutOpusSlices` resolved `true` (*Disabled* otherwise), once per invocation, after step 1 has settled with no slice standing as `NEEDS SPLIT`, and before step 2.  After a step-1 STOP it never runs.  It walks the slice set in ascending change id order, one slice at a time, on both gate paths, and reads no other configuration key.

2. **Offered.**  A slice is offered when line 1 of its `effort.md` is an explicit `opus` and it is not a descendant of an opus split from this invocation.

3. **Declines, checked in this order.**
   - Line 1 is missing, does not match `^(haiku|sonnet|opus)\.(low|medium|high|xhigh)$`, or is not `opus`.
   - Line 1 is `opus.xhigh`.  No other artifact is read.
   - The id is in the re-cut id set, the over-cap lock is set, the slice is at depth 2, or the real slice count has reached `max(originalCount * 3, originalCount + 2)`.
   - The epic has no `openspec/changes/XXXX_00_*/brainstorm.md`.
   - The slice's `## Build state` is `RED`, or an active change's `## Build state` names this id as its closing change.
   - No size signal can be named from `tasks.md`, the `specs/**/spec.md` files, `proposal.md` and `design.md`: more than 30 checkboxes (`- [ ]` and `- [x]`), more than 3 delta files, or broad blast radius as `commands/effort.md`'s decision table means it.

4. **The call.**  Take the snapshot (*Failure*).  Invoke `/ptp:plan-multiple <id>` with the opus re-cut input of `commands/plan-multiple.md` and the resolved `parallel` posture.  Take its step-6 report verbatim.

5. **Outcomes.**
   - A split is an ordinary re-cut under *Auto re-cut*'s "If it splits" rule.  The parent id joins the re-cut id set.  A child whose `/ptp:plan` returns `NEEDS SPLIT` is re-cut by the planner trigger under step 1's rules, its lineage STOP included.  A successfully planned child that rates `opus` or declares `RED` is kept.
   - A no-op is a decline, a fallback, the implementation-already-started STOP, or a `refused`, failed or `needs-human-action` run whose snapshot is unchanged.  It leaves the plan untouched, adds nothing to the re-cut id set, and moves to the next slice with no STOP and no manual-command recommendation.
   - Any other failure STOPs before step 2, reported as step 1 reports a failed re-cut.

## Disabled

When `plan.recutOpusSlices` resolved `false`, the pass does not run: no walk, no listing, no `/ptp:plan-multiple` call and no record.  `opusGrowth` stays 0 and every slice keeps its rating.  The *Opus re-cut* report section is the line `Opus re-cut: disabled by config (plan.recutOpusSlices is false)` alone.  A `stages/opus-recut.json` from an earlier run is left as it is.

## Failure

Before the call, the orchestrator lists every file and folder path under `openspec/changes/` and `openspec/brainstorms/` with its size and last-write time; an absent folder lists as empty.  If that listing cannot be taken, the slice is declined.  After a failed run it lists them again, and any difference, or a second listing that cannot be taken, counts as a change and STOPs.

## Record

The pass writes `stages/opus-recut.json`, a stage record of kind `opus-recut`, for every slice it walked.  It writes them all in one batch, as its last act, when it ends or STOPs.  The batch comes after the last listing comparison (*Failure*), so no record or temporary file falls between a listing and its comparison.  Apart from a split's descendants (item 1), a slice the pass never reached gets no record.

1. **State.**
   - Line 1 parses as `sonnet` or `haiku`: `not-needed`.
   - Any other decline, a missing or unparseable line 1 and an untakeable listing (*Failure*) included: `declined`.
   - A fallback: `fallback`.
   - The implementation-already-started STOP, or a `refused`, failed or `needs-human-action` run whose snapshot is unchanged: `failed`.
   - A split: `split`, written into every surviving descendant, grandchildren included, once the lineage has settled, whether or not the pass walked it and whatever state a walk gave it.
   - A STOP on a changed listing: `failed` for the failing slice.  A folder the failed attempt created gets no record.
2. **Fields.**  `terminalState`, and three optional ones.  `reason` holds the reason the pass kept for the slice (*Report outcomes*), so a kept opus child's carries the kept reason, and is left out when the pass kept none.  `effortLine` holds the slice's own `effort.md` line 1 as the pass read it on its walk, left out when absent.  `opusParent` holds the original opus parent id, on a split record only.
3. **Where.**  Only into an `openspec/changes/<id>/` folder that already exists, creating `stages/` when absent.  Never create a slice folder, because `/ptp:plan-multiple` reads a folderless id differently.  When the changed-listing STOP's failing slice has no folder, the report says, outside *Opus re-cut*, that it got no record.
4. **How.**  For each record, run `node scripts/ptp-stage-record.js write --folder <absolute slice folder> --kind opus-recut`, the script being named relative to the ptp checkout, with the fields as one JSON object on stdin.  The script adds `kind` and `timestamp`.  Never write a script of your own for a record.  A re-run overwrites.  A failed run is reported with the script's reason, and the batch goes on.
5. **Non-deciding.**  No step reads the record to decide anything, and a failed write changes no terminal state.

## Invariants

Phase A keeps a running total `opusGrowth`, starting at 0.  Each opus split adds its child count minus 1 as it is spliced in, before any child's re-cut is checked.  For the pre-check and post-check, `currentTotal` is the real slice count minus `opusGrowth`, and `originalCount` never changes.  Its children keep the parent's depth.  A later planner-trigger or budget-trigger re-cut of one of its children counts as usual.

## Report outcomes

The pass keeps one outcome in the session for each slice it walks, a slice spliced in during the pass included.  It sets the outcome when it leaves that slice.  The *Opus re-cut* report section of `skills/ptp-full/SKILL.md` renders these outcomes and never reads them from a file.

A successful split's outcome is `split into <child ids>`.  Every other walked slice's outcome is `not split, because <reason>`, with one of these reasons:

- `effort.md line 1 is missing or unparseable` — Phase B will apply it as `opus.high`.
- `already sonnet` or `already haiku` — line 1 names that model.  The report prints no line for these two.
- `opus.xhigh`.
- `id already re-cut`, `over-cap lock`, `depth cap` or `growth cap` — the guard or cap that declined it.
- `no container brainstorm.md`.
- `declares RED`, or `closing change of <RED id>`.
- `no size signal`.
- `fallback, plan kept`.
- `no pre-call snapshot` — the *Failure* listing could not be taken.
- `failed attempt: <reason the re-cut reported>` — the implementation-already-started STOP, a failure that changed nothing, or a failure that STOPs the run, even after a cut.
- `kept opus child of split parent <X>` — a descendant of opus split `<X>` from this invocation whose line 1 is `opus`.
