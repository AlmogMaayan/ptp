## Decisions

**The record moves before its brainstorm.**  Step 4 moves `stages/brainstorm-run.json` first, then `brainstorm.md`, then deletes the parent.  A run that dies halfway then never leaves a moved brainstorm whose record sits in a folder about to be deleted.

The file is moved as it is, so `dispatch` keeps naming the run that wrote the text.  The target `stages/` folder is created when needed.

**The record only follows its file.**

| What step 4 does with `brainstorm.md` | What happens to the record |
|---|---|
| Moves it into the new container or the first child | It moves into that folder's `stages/` |
| Moves it to `openspec/brainstorms/` | It is deleted with the parent |
| The parent has none | An orphan record is deleted with the parent |
| Moves nothing (container mode, folderless re-cut, opus fallback) | It stays where it is |

A parent without a record moves only its brainstorm.  That is normal for older changes, so it is not reported as a problem.

**A failed record write or move changes nothing else.**  Step 4 goes on, and beat 2 returns its normal block.

**Record check, before the members.**  After a valid slice list and before the first member, when beat 2 put `brainstorm.md` into a change folder, the outer session reads `stages/brainstorm-run.json` there.  It keeps the result for step 6:

- Beside a capsule, step 6 reports a record that is missing or unreadable, or one without a usable `dispatch`.
- Beside a moved brainstorm, the moved-files line names the record when it is there.

The check must come this early.  A re-cut's first child may write its own `brainstorm.md` and record over the moved ones.

It is an outer-session read, so it needs no new line in beat 2's return.  It decides nothing: members start either way, and a gap does not make the run unsuccessful.

**Why the report rule needs a change.**  Step 6 limits its content to the joined member results and beat 2's terminal metadata.  The record check is neither, so reporting it would break the rule.  The check becomes a third allowed input.  It is fixed before any member starts, so a serial and a parallel run still give the same report.

**The container's writes stay in beat 2.**  A capsule and its record come from the same run, before any member starts.  Safety condition 1 therefore still holds, but its text must no longer say that the container is written once.

## Codex runs

A Codex beat-2 run has no Skill tool, so the command's *Codex work-prompt delivery* bullet must name the reference file for beat 2.  Members get it through `/ptp:plan`'s own delivery note.
