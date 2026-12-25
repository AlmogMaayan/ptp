# The authoring run records

This file is the single source of truth for the `brainstorm-run` and `plan-run` stage records: their shapes, who writes them, when, who does not, and the notices.  Writers link here and add no rule of their own.

Both are lifecycle records of the stage-record family.  They decide nothing: no gate, guard or skip rule reads them.

## Shapes

Save `stages/brainstorm-run.json` in the change folder with this call, `scripts/ptp-stage-record.js` being named relative to the ptp checkout:

```bash
node scripts/ptp-stage-record.js write --folder <absolute change folder> --kind brainstorm-run <<'JSON'
{ "terminalState": "completed", "dispatch": { "model": "opus", "effort": "high" } }
JSON
```

`stages/plan-run.json` is saved by the same call with `--kind plan-run`.

The script adds `kind` and `timestamp`.  Never write a script of your own for a record.  A Codex main run may start outside the ptp checkout, so a Codex work prompt carries the script's absolute path.

`completed` is the only `terminalState` of either kind.  `dispatch` follows the copy and omit rules of [`dispatch-record.md`](dispatch-record.md): the lifecycle shape, with the values of the run that wrote the file.

A new record replaces an older one.  A failed run changes nothing: see *Notices*.

## `brainstorm-run`: who writes it, and when

The run that writes its own `brainstorm.md` into an `openspec/changes/<id>/` folder, an epic container included, saves the record right after that file:

- the steps of `/ptp:brainstorm`, a `/ptp:brainstorm-decompose` member included;
- `/ptp:brainstorm-full` Phase A;
- the steps of `/ptp:plan`, a `/ptp:plan-multiple` member included;
- the decompose run of `/ptp:brainstorm-decompose`, for its container capsule, before any member starts;
- beat 2 of `/ptp:plan-multiple`, for the decompose capsule it writes into a new epic container, before any member starts.

The author is the run that saved the file, not the `ptp-brainstorming` skill, which still writes exactly one file, and not the outer session.  A rule that limits a run to writing `brainstorm.md` allows this record.  A plan run that copies a general brainstorm and then replaces that copy with its own text is the author.

These get no record:

- a copied or materialized `brainstorm.md`;
- a review fix, which leaves the record as it was, absent or present;
- a file under `openspec/brainstorms/`.

## Move rule

This rule binds `/ptp:plan-multiple` step 4 when it splits a parent change folder.

The record moves before its brainstorm: step 4 moves `stages/brainstorm-run.json` first, then `brainstorm.md`, then deletes the parent.  A run that dies halfway then never leaves a moved brainstorm whose record sits in a folder about to be deleted.  The file moves unchanged, so `dispatch` keeps naming the run that wrote the text.  Create the target `stages/` folder when needed.

The record only follows its file:

| What step 4 does with `brainstorm.md` | What happens to the record |
|---|---|
| Moves it into the new container or the first child | It moves into that folder's `stages/` |
| Moves it to `openspec/brainstorms/` | It is deleted with the parent |
| The parent has none | An orphan record is deleted with the parent |
| Moves nothing (container mode, folderless re-cut, opus fallback) | It stays where it is |

No other `stages/` file moves.  A parent without a record moves only its brainstorm, which is normal for an older change and is not a problem to report.

A failed record write or move changes nothing else: step 4 goes on, and beat 2 returns its normal block.

## `plan-run`: who writes it, and when

A run of `/ptp:plan`'s planning steps, a `/ptp:plan-multiple` member included, saves it as its **last write**.  The order is: artifacts, `effort.md`, check, `plan-run.json`, report.  The check is step 5 of `commands/plan.md`: validation, lint and sizes in one run.

Save it only when every planning artifact is written and `npx -y openspec validate <id> --strict` passed on the final text.  Linter findings do not block it.  A keyed budget overrun that the linter reports is either trimmed, and validation then passes again on the trimmed text, or ends in `NEEDS SPLIT`.

A refused or failed run, or one that returns `NEEDS SPLIT`, writes no `plan-run` record and leaves an earlier one as it is.

## Notices

A failed record write changes nothing else: the run keeps its result and an older record stays as it was.  The writer's report names each problem in one line:

- `record notice: <record path> was not written: <reason>`
- `record notice: <record path> has no dispatch`

A caller that sums up a writer's report passes these lines on.

The `/ptp:brainstorm-decompose` decompose run and beat 2 of `/ptp:plan-multiple` add no notice line, because any extra line in their return makes it a refusal.  Each command's outer session checks the capsule's record instead.
