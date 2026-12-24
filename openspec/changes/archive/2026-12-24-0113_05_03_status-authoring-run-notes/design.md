## Decisions

**The brainstorm note follows the file, and the record has no fallback of its own.**  Status first decides which `brainstorm.md` the row shows, the story's or the container's.  It then looks for `stages/brainstorm-run.json` in that same folder only.

| `brainstorm.md` shown | Record read |
|---|---|
| the story's own | the story's; the container's is not tried |
| the container's | the container's; the story's is not tried |
| none | none, so no note |

A second lookup would name a run that wrote a different file.

**The plan note has no container case.**  A container never holds a plan, so `stages/plan-run.json` is read only from the folder the table is rendered from, active or archived.

**Unknown is silent.**  This differs from the opus re-cut note on the same plan row, which prints `not checked`.  The re-cut note stays as it is.

**The `ran at` part is not defined again.**  `0113_04_stage-record-run-model` gives `commands/status.md` the format and the rule for an unusable `dispatch`.  The new rule reuses it for a lifecycle record.  When `dispatch` is unusable, the note stops after `completed`.

**Notes are added, never swapped in.**  Existing text on both rows stays: the container name, the artifact list, the `design:` disclosure and the re-cut note.

One example of each:

```
brainstorm run: completed, ran at opus/high
plan run: completed
```
