## Decisions

**The rule lives in one new section.**  `skills/ptp-run-at-model/references/family-default-target.md` gets `## Plan target`, directly after *Scored target*.  Commands cite it.  The rubric, *Scored target* and the printing rule of 0113_01 stay as they are.

**The rule has two separate steps.**  Step 1 is a valid `models.plan` entry.  Step 2 is the *built-in plan target*, `opus.high`.  0113_03_02 replaces only step 2.

**Validity is the `models.<family>` rule.**  A bad value rejects that layer only and never stops the command.  Any model the `model:` token accepts is allowed, `haiku` and `fable` included.

**The entry is read before the branch guard.**  The guard can stash the working tree, which could hide an uncommitted project config.

| Command | When the entry is read |
|---|---|
| `/ptp:plan` | after step 1 settles the change id |
| `/ptp:plan-multiple` | in beat 1, after the epic allocation, once for all members |

Beat 2 returns no target, so its return grammar does not change.

**Printing.**  Both commands print one line right before each main run, beat 2 included.  A member's line starts with its slice id, because members can start together.

**`models.plan` is entry 36, at the end of the registry.**  The `config` spec fixes `epic-id-generator` as entry 34 and `learning-mode` as entry 35.  Placing the key beside the other `models.*` entries was rejected, because it would renumber both.

**The spawn-site audit does not change.**  Its `opus.high` row judges built-in targets, and the built-in plan target is still `opus.high`.  The family commands stay in that row for the same reason.

## Codex

The caller literal stays `opus.high` in both commands, whatever `models.plan` holds.  A `sonnet.high` literal would select no tier and fall back to flat `codex.*`, which would silently skip `codex.judgment.*`.  The printed line names the values sent to Codex.

## Callers

- `/ptp:full` and `/ptp:full-plan` need no new input.  Their two sentences that call the plan phase `opus.high` in `skills/ptp-full/SKILL.md` are corrected.
- `fast:` in the full family is unchanged.  Its union of targets still holds beat 2's `opus.high`, so the `fast-mode` spec stays true.
- A direct `/ptp:plan fast:on` with a `sonnet` target reports the existing non-opus no-op.
- A direct `/ptp:plan-multiple fast:on` is classified by beat 2.  A member carries the fast note only when its own model is `opus`.
- The fallback of `/ptp:plan-multiple` calls `/ptp:plan`, which resolves its own target.

## Requirements shared with other slices

`run-at-model`, *Family commands resolve their default target from the family config entry*, is also changed by 0113_01.  The `MODIFIED` text here is 0113_01's text plus two edits: the paragraph on `/ptp:plan` and the last scenario.  Archiving in story order keeps both.  If a review changes 0113_01's copy, the first task carries that change over.
