## The `## Record` section

It goes in `skills/ptp-full/references/opus-recut.md`, between `## Failure` and `## Invariants`.  Copy:

```
## Record

The pass writes `stages/opus-recut.json`, a stage record of kind `opus-recut`, for every slice it walked.  It writes them all in one batch, as its last act, when it ends or STOPs.  The batch comes after the last listing comparison (*Failure*), so no record or temporary file falls between a listing and its comparison.  A slice the pass never reached gets no record.

1. **State.**
   - Line 1 parses as `sonnet` or `haiku`: `not-needed`.
   - Any other decline, a missing or unparseable line 1 and an untakeable listing (*Failure*) included: `declined`.
   - A fallback: `fallback`.
   - The implementation-already-started STOP, or a `refused`, failed or `needs-human-action` run whose snapshot is unchanged: `failed`.
   - A split: `split`, written into every surviving descendant, grandchildren included, once the lineage has settled, whatever state its own walk gave it.
   - A STOP on a changed listing: `failed` for the failing slice.  A folder the failed attempt created gets no record.
2. **Fields.**  `kind`, `terminalState` and `timestamp`.  `reason` holds the reason the pass kept for the slice (*Report outcomes*), so a kept opus child's carries the kept reason, and is left out when the pass kept none.  `effortLine` holds the slice's own `effort.md` line 1 as the pass read it on its walk, left out when absent.  `opusParent` holds the original opus parent id, on a split record only.
3. **Where.**  Only into an `openspec/changes/<id>/` folder that already exists, creating `stages/` when absent.  Never create a slice folder, because `/ptp:plan-multiple` reads a folderless id differently.  When the changed-listing STOP's failing slice has no folder, the report says, outside *Opus re-cut*, that it got no record.
4. **How.**  Write a temporary file in the same `stages/` folder, then rename it over `opus-recut.json` (the atomic write protocol of `skills/ptp-review-loop/SKILL.md`).  A re-run overwrites.  A failed write is reported, its temporary file is removed, and the batch goes on.
5. **Non-deciding.**  No step reads the record to decide anything, and a failed write changes no terminal state.
```

## Decisions

- **One batch, at the end.**  A record written mid-pass would sit between a later slice's two listings and STOP the run (`opus-recut.md:26`).  A split lineage also settles only after its `NEEDS SPLIT` children are re-cut (`opus-recut.md:20`).  Writing per slice was rejected for both reasons.

- **A missing or unparseable line 1 is `declined`, not `not-needed`.**  Phase B applies such a slice at `opus.high` (`skills/ptp-full/SKILL.md:258`), so the re-cut was needed and did not happen.

- **A kept opus child is `split`.**  It is a descendant of a split, and the vocabulary has no `kept` state.  The kept fact rides in `reason`.  Recording it as `declined` was rejected: the child was never offered, so nothing declined it.  The same holds for a `sonnet` descendant, which is `split`, not `not-needed`.

## Spec delta composition

0106_01 also modifies the requirement "Phase A offers an explicitly opus-rated slice an optional re-cut", changing only the **THEN** of *A run with no explicit opus slice is unchanged*.  Archive replaces a `MODIFIED` requirement wholesale, and 0106_01 archives first.  So this slice's block already carries 0106_01's clause in that scenario beside its own, under the main spec's scenario names.  Task 2.1 re-checks this at apply time, in case 0106_01's block changed after this plan.
