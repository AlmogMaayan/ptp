## Decisions

**Planning adds rows, not rules.**  0113_01 and 0113_02 built two tables that take one row per stage.  This slice adds a `plan` row to each.  The rubric, the pin and the printed line stay with their owners, and commands only cite them.

**The score replaces one step.**  0113_03_01 resolves a valid `models.plan` entry, else the *built-in plan target*, `opus.high`.  Only that second step changes.  A valid entry stops the scoring, so the `brainstorm.md` is not read for it.

**When a run is scored.**  `/ptp:plan` scores after the change id is settled and before the branch guard.  The guard can stash the working tree, which could hide the `brainstorm.md` to score.  `/ptp:plan-multiple` scores all unpinned members after beat 2 returns and before the first member starts, because the slice scopes and any moved `brainstorm.md` do not exist earlier.  Beat 2 returns no target, so its return grammar does not change.

**The audit follows the score.**  `plan` and the members of `plan-multiple` belong in the scored-run row of the audit table, whose verdict is "No fixed target to downgrade".  Beat 2 stays in the `opus.high` row.

## Text for the tables

Row for *Input and floor* in `commands/effort.md`, and the paragraph to put below that table:

```
| plan | the decision source (below); else a `/ptp:plan-multiple` member's scope and dependency notes; else the brainstorm row's text | `sonnet.high` |

For the plan stage, the decision source is the `brainstorm.md` that *Preconditions* in `commands/plan.md` makes the run plan from: the story folder's file, also when a re-cut moved it there; for a container id, the container's file, read in place; else the general `openspec/brainstorms/` file the run would copy. For a story id, the container's `brainstorm.md` is context only and is never scored.
```

Row for *Scored target* in `family-default-target.md`, the note that replaces 0113_02's member note, and one new bullet:

```
| plan | steps 2-6 of `/ptp:plan`, and each per-slice member of `/ptp:plan-multiple` |

The one exception to *Resolution*'s "before it spawns anything": a `/ptp:brainstorm-decompose` or `/ptp:plan-multiple` member needing a score is scored on its own, after beat 2 returns and before the first member starts. Its target line starts with its slice id.

- For the plan stage the pin is `models.plan`, and the score is the built-in plan target of *Plan target*. Beat 2 of `/ptp:plan-multiple` is unscored.
```

## Codex

The caller literal stays `opus.high` in both commands.  A scored `sonnet.high` would select no tier and fall back to flat `codex.*`, which would silently skip `codex.judgment.*`.

## Callers

- The fallback of `/ptp:plan-multiple` calls `/ptp:plan`, which scores itself.
- `fast:` needs no new rule.  0113_03_01 already handles a planning run whose model is not `opus`.

## Requirements shared with 0113_03_01

Two small requirements of that slice hold the text this one replaces: the built-in plan target (`run-at-model`) and the default shown for `models.plan` (`config`).  They are `MODIFIED` here under the same names, so archiving in story order leaves no contradiction.  All other deltas are `ADDED`.  If a review renames one of the two, task 1.1 carries the new name over.

## Risks

- A long `brainstorm.md` costs outer-session tokens → it is read for scoring only when no entry pins the target.
- A planning run at `sonnet` may write weaker artifacts → the floor is `sonnet.high`, unclear text gives `opus.high`, and plan review keeps its own target.
