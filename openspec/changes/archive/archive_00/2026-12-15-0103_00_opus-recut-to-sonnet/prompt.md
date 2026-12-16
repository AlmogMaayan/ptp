# Prompt

## Understanding

### Original request

The user's request, word for word:

> if an openspec change get the model  opus (in effort.md) try to break it to smaller changes that sonnet can handle. this is not mandatory, but as "try if possible". i don't want bugs as a result.

### What it will do

When planning gives an openspec change an opus rating (line 1 of its `effort.md` is `opus.<anything>`), ptp will try to re-cut that change into smaller changes that each rate sonnet on their own.

The attempt is always on.  There is no config key and no switch to turn it off.

It is still best-effort.

If the change does not split cleanly, it stays as one opus change with its existing plan untouched.  The run carries on with no stop and no error.

The split must not cause bugs, so nothing is cut or down-rated just to reach sonnet.

### Key assumptions

1. Trigger: an explicitly written `opus` on line 1, at any effort.  The `opus.high` default for a missing or unreadable file (`skills/ptp-full-apply/SKILL.md:28`) does not count.
2. Timing: at planning time, right after `/ptp:plan` writes `effort.md` (`commands/plan.md:135-139`), before plan review and before apply.  A change whose implementation has started is never re-cut (`commands/plan-multiple.md:98`).
3. Mechanism: a third trigger on the existing auto re-cut in `skills/ptp-full/SKILL.md:124-136`, with the same guards and caps (`:177-214`) and no new decomposition engine.
   - It is always on in the same way as the planner trigger, which "reads no configuration key" (`skills/ptp-full/SKILL.md:127-129`).  Nothing is added to `/ptp:config` or the README config table.
   - It calls `/ptp:plan-multiple <id>` in re-cut mode.  Today re-cut mode is selected only by a size halt (`commands/plan-multiple.md:60`); a planned change with no halt gets a fresh epic instead (`commands/plan-multiple.md:59`).  So an opus rating becomes a third reason to select re-cut mode.
4. "Sonnet can handle": each child's own `effort.md` says `sonnet` or `haiku`, scored by the unchanged rubric.  The rubric is not loosened.
5. "If possible": split only when the opus rating comes from size, such as more than 30 tasks, more than 3 spec deltas, or broad blast radius (`commands/effort.md:49,52,73-74`).  The work must also be two or more real units (`commands/plan-multiple.md:339`, "Do not force a split").  `effort.md` stores no reason for its rating (`commands/effort.md:87-89`), so the size-or-subject check reads the change's artifacts again.
6. Subject-driven opus stays opus: concurrency, security/auth, migration, novel architecture and cross-service work keep their rating (`commands/effort.md:53-57,75-76,82`).  At most the risky core is isolated in one opus slice and the rest go to sonnet, so a mixed result is fine.
7. "No bugs" covers both senses.  In the split work, dependency edges are verified against the code (`commands/plan-multiple.md:162`) and every slice still gets plan review and dual code review.  In ptp itself there is no off switch to fall back on, so safety rests on the "stays opus" path being a true no-op:
   - A run with no explicitly opus-rated slice behaves exactly as today.
   - A declined attempt deletes, moves and re-plans nothing.  Today's fallback runs a single `/ptp:plan` again (`commands/plan-multiple.md:170`); this trigger skips that, because the plan already exists.
   - A declined attempt does not count as a re-cut of that id.  Otherwise "No id is re-cut twice" (`skills/ptp-full/SKILL.md:180-183`) would block a later budget-halt re-cut of the same slice.
   - A guard or cap that stops this trigger means "keep it opus and carry on", not the lineage STOP the other two triggers use (`skills/ptp-full/SKILL.md:177-179`).
   - It runs only after the `NEEDS SPLIT` re-cuts have settled, so the optional trigger never takes cap room from the mandatory one.
8. Goal and cost: cheaper apply runs, paid for with more planning.
   - With always on, the cost lands on most orchestrated runs in this repo, because `opus.medium` is the common landing spot (`commands/effort.md:82`).  The user chose always on when this was put to them, so it is treated as accepted.
   - Each attempt that reaches `/ptp:plan-multiple` costs one `opus.high` decompose run (`commands/plan-multiple.md:81`), and each child is planned at `opus.high` (`commands/plan-multiple.md:287-289`).
   - Many attempts will end in "stays opus", because the first decomposition already asked for the smallest coherent units (`commands/plan-multiple.md:152`).

### Open questions

These four questions are still open.  Each one carries the assumption that holds until the user answers it.

1. What if the children still rate opus?  Re-cut deletes the parent plan before the children are planned and scored (`commands/plan-multiple.md:174,178`), so the original cannot be restored.  Assumption: the decomposer predicts each child's rating with the rubric and cuts only when it can say why each child avoids every opus trigger.  A wrong prediction is kept and reported, and that lineage is not re-cut again for this reason.
2. Automatic everywhere, or only in the orchestrated flows?  "Always on" is read as "no switch", not "in every command".  Assumption: automatic in `/ptp:full`, `/ptp:full-plan` and backlog runs, which invoke `ptp-full` inline (`skills/ptp-backlog-run/SKILL.md:44`).  Standalone `/ptp:plan` and `/ptp:plan-multiple` only print a suggestion to run `/ptp:plan-multiple <id>`, as they do for `NEEDS SPLIT` (`commands/plan.md:163-169`).
3. How cheap must the "stays opus" answer be?  (raised by always on).  With no switch, every opus slice in every orchestrated run pays for the attempt.  Assumption: the orchestrator first does a cheap check on the change's artifacts and declines the clear cases, where the rating comes only from a subject in assumption 6 or the change is plainly one small unit.  Only the rest pay for the `opus.high` decompose run.
4. Code-review strength for the sonnet children.  The review model follows each slice's own rating (`skills/ptp-full-apply/SKILL.md:28`), so sonnet children get a `sonnet.high` review where the unsplit change would have had an opus one.  With always on this becomes the default for every split change, not something the user opted into.  Assumption: leave that rule alone; `models.apply-review` (`skills/ptp-full-apply/SKILL.md:30`) can already pin reviews to opus.  This is the most direct bug-risk lever, so it deserves an explicit answer.

## Assumptions

Each bullet is a short form of an item in the Understanding section.  The file and line citations are there.

- User decision, not a guess: the attempt is always on, with no config key and no off switch.  This comes from the user's correction.
- The trigger is an explicitly written `opus` on line 1 of `effort.md`, at any effort.  The `opus.high` default for a missing or unreadable file does not count.
- The attempt runs at planning time, right after `/ptp:plan` writes `effort.md`, before plan review and before apply.  A change whose implementation has started is never re-cut.
- The mechanism is a third trigger on the existing auto re-cut in `ptp-full`, with the same guards and caps and no new decomposition engine.  An opus rating becomes a third reason for `/ptp:plan-multiple <id>` to select re-cut mode.
- Nothing is added to `/ptp:config` or the README config table.
- "Sonnet can handle" means each child's own `effort.md` says `sonnet` or `haiku` under the unchanged rubric.  The rubric is not loosened.
- "If possible" means the opus rating comes from size and the work is two or more real units.  The size-or-subject check reads the change's artifacts again, because `effort.md` stores no reason.
- Subject-driven opus stays opus.  A mixed result, with the risky core in one opus slice and the rest at sonnet, is fine.
- "No bugs" covers both the split work and ptp itself.  With no off switch, the "stays opus" path must be a true no-op.
- A declined attempt deletes, moves and re-plans nothing, and it does not count as a re-cut of that id.
- A guard or cap that stops this trigger means "keep it opus and carry on", not a lineage STOP.
- This trigger runs only after the `NEEDS SPLIT` re-cuts have settled.
- The goal is cheaper apply runs, paid for with more planning.  The user chose always on when the cost was put to them, so the cost is treated as accepted.
- Not yet confirmed, open question 1: the decomposer predicts each child's rating and cuts only when it can say why each child avoids every opus trigger.  A wrong prediction is kept and reported, and that lineage is not re-cut again for this reason.
- Not yet confirmed, open question 2: the attempt is automatic only in `/ptp:full`, `/ptp:full-plan` and backlog runs.  Standalone `/ptp:plan` and `/ptp:plan-multiple` only print a suggestion.
- Not yet confirmed, open question 3: the orchestrator first does a cheap check on the change's artifacts and declines the clear cases.  Only the rest pay for the `opus.high` decompose run.
- Not yet confirmed, open question 4: the rule that the review model follows each slice's own rating is left alone.  `models.apply-review` can already pin reviews to opus.

## Source

Captured via /ptp:prompt-write on 2026-12-15.
