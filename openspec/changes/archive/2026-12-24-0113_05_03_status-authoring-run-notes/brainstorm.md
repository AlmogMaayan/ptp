## Decision

`/ptp:status` shows who wrote the brainstorm and who wrote the plan, as one note on each of those two rows.

The data is already on disk.  Slice `0113_05_01_authoring-run-writers` saves `stages/brainstorm-run.json` and `stages/plan-run.json`, and each carries `dispatch`.

The notes follow the way status already shows the opus re-cut record: a note on an existing row that changes no cell (`commands/status.md:105-111`).

The brainstorm row can show a `brainstorm.md` that lives in the epic container (`commands/status.md:50`).  Its note is therefore read from the folder that holds the file being shown.

## Alternatives

- Add two new table rows — rejected: the table is fixed at nine rows, and a run record is a detail of a step, not a step.
- Show "not recorded" when a record is missing, as the opus re-cut note does — rejected: every older change would show it twice.
- Always read `brainstorm-run` from the story folder — rejected: a story that shows the container's brainstorm would then lose the note, or name the wrong run.

## Assumptions

- `0113_04_stage-record-run-model` lands first and gives status the `ran at <model>/<effort>` form and the rule for an unusable `dispatch`.
- The two kinds, their one state `completed`, and the container's right to hold `brainstorm-run` come from `0113_05_01_authoring-run-writers`.
- The status spec says a moved container lives in `openspec/epics_00/` (`openspec/specs/status/spec.md`), but the command reads `openspec/changes/archive/archive_00/` (`commands/status.md:31`).  This change keeps both texts as they are, because the new note works from whichever folder is rendered.
