## Decision

`/ptp:plan-multiple` gets two rules for the `brainstorm-run` record that slice `0113_05_01_authoring-run-writers` introduces.

First, beat 2 saves the record beside the capsule it writes into a new epic container (`commands/plan-multiple.md:185`).

Second, when step 4 moves `brainstorm.md` into another change folder, the record moves first, unchanged.  Today the whole `stages/` folder is deleted with the parent (`commands/plan-multiple.md:182-184`).  The record is the one exception, because it still describes the moved file.

Beat 2 cannot report a record problem, because any extra line in its return is a refusal (`commands/plan-multiple.md:140-146`).  So the outer session looks at the record before it starts the members, and step 6 reports what is missing.

Step 6 may only use the member results and beat 2's metadata today (`commands/plan-multiple.md:334`).  That rule must also allow this check.  The check happens before any member starts, so the report still does not depend on which member finishes first.

## Alternatives

- Delete the record when `brainstorm.md` moves — rejected: nobody could see which run wrote the moved file.
- Add a record line to beat 2's return — rejected: the return is a strict format that beat 3 parses, and the slice list does not need it.
- Let the outer session write the capsule's record — rejected: the run that writes a brainstorm records it, and a second writer would break that rule.
- Check the record after the members join — rejected: in a re-cut the first child may have replaced it by then.

## Assumptions

- A `brainstorm.md` that goes to `openspec/brainstorms/` leaves its record behind, because that folder holds no stage files.  The record is deleted with the parent.
- For a plain re-cut the spec sends `brainstorm.md` to `openspec/brainstorms/` (`openspec/specs/change-selector/spec.md:68-71`), but the command sends it to the first child (`commands/plan-multiple.md:182`).  The move rule works for both, so this change does not settle that mismatch.
- `/ptp:brainstorm-decompose` moves nothing, and its own capsule record belongs to `0113_05_01_authoring-run-writers`.
- The `stage-records` spec needs no delta here, because that slice defines the kind and its fields.
