## Decisions

The README text is fixed here so the apply step transcribes it and makes no wording choice.  Every claim comes from the final `0103_01`–`0103_04` spec deltas.

### Row clause (`README.md:210` and `README.md:211`)

Each row gets the same insertion, placed right after its only `under the existing caps`:

```text
; a slice whose `effort.md` explicitly rates it `opus` is offered one best-effort re-cut (not repeated on its descendants in that run) aimed at sonnet-rated children, and a declined attempt is a no-op
```

On line 210 it lands before the `)` that closes the plan-phase parenthesis.  On line 211 it lands before `. Writes no code.`

### Changelog row (new line directly above `README.md:393`)

```text
| **0.40.0** | Opus re-cut, owned by the new `skills/ptp-full/references/opus-recut.md`: in `/ptp:full`, `/ptp:full-plan` and backlog runs, `ptp-full` Phase A gains a third auto re-cut trigger. After the `NEEDS SPLIT` re-cuts settle and before plan review, each slice in the slice set whose `effort.md` line 1 is an explicit `opus` is offered one best-effort re-cut aimed at sonnet-rated children. It is always on and reads no config key. A cheap check that only declines rejects `opus.xhigh`, an id already re-cut in this run, a slice the depth cap, growth cap or over-cap lock blocks, a slice whose epic has no container `brainstorm.md`, a slice that declares `RED` or that an active `RED` change names as its closing change, and a slice with no size signal (more than 30 tasks, more than 3 spec delta files, or broad blast radius). `/ptp:plan-multiple` takes an explicit opus re-cut input that selects re-cut mode, and it splits only into two or more independently shippable units with no child predicted to declare `RED`, at most one child predicted `opus` and only by a subject row of the effort rubric (concurrency, security, migration, novel architecture, cross-app coordination), never by size alone, and at least half the parent's checkboxes in children predicted below `opus`; anything else, a parent with no checkbox included, falls back. A decline, a fallback, the implementation-already-started STOP, or a refused, failed or `needs-human-action` run that changed nothing under `openspec/changes/` or `openspec/brainstorms/` is a no-op: the plan stays untouched, the id does not count as re-cut, and the run goes on with no STOP and no recommended command. Any other failure STOPs the run before plan review. An opus split's children keep the parent's depth, its growth is left out of the planner and budget triggers' cap checks, each child keeps its own rating, no descendant of the split is offered again in that run, and the parent's `brainstorm.md` moves to `openspec/brainstorms/<parent-id>-brainstorm.md`. The "Auto re-cut slices" report names each opus split, each child's rating, each fallback and each failed attempt the run survived. A typed `/ptp:plan` or `/ptp:plan-multiple` is unchanged (0103_01–0103_05). |
```

## Invariants

- The inserted text holds no `|`, so neither table gains a column.

- The changelog row is one physical line, and no existing row changes.

- Each manifest changes only its version string.

- No sibling slice edits `README.md` or a manifest, so `git diff --numstat` shows `3 2` for `README.md` and `1 1` for each manifest.
