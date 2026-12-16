## Decision

Beat 2 of `/ptp:plan-multiple` gets a cut rule that applies only when the opus re-cut input is present.  It lives in steps 2 and 3 of `commands/plan-multiple.md` (`:152-170`), the only place where beat 2 decides how to cut and whether to split.

Step 2 gains one paragraph.  Each parent checkbox and each spec-delta requirement goes to exactly one slice.  That slice's scope carries their content and every parent-plan constraint on them.  Each slice's rating is predicted with the unchanged `commands/effort.md` apply rubric.

Step 3 gains a four-condition split test (`brainstorm.md` of the epic container, *Cut rule*).  If any condition fails, step 3 returns `PLAN-MULTIPLE-FALLBACK`.  A prediction never sets a model.

Without the input, steps 2 and 3 behave as they do today.  No caller passes the input yet, so the slice ships `GREEN`.

## Alternatives

- Put the rule in a new reference file.  Rejected: `commands/plan-multiple.md` owns the decomposition protocol and has no owning skill (`scripts/check-prompt-budgets.js:99`), so a second file would split one protocol across two owners.
- Let step 3 rewrite a failing cut into a smaller one.  Rejected: the epic's no-bugs rule says nothing is cut just to reach sonnet (container `prompt.md`, *What it will do*).
- Only one other direction stays viable: the rule wording.  It cites the rubric rather than copying it, so `commands/effort.md` stays its only owner (`commands/effort.md:135-138`).

## Assumptions

- The input's name and its parsing belong to `0103_01_plan-multiple-opus-recut-input`.  This slice only reads "the opus re-cut input is present" and does not depend on how that slice words it.

- A parent with no `tasks.md` checkbox cannot meet the half-of-checkboxes condition, so it falls back.  The opus trigger only fires on a planned slice, but a folderless re-cut has no `tasks.md` (`commands/plan-multiple.md:96`).

- "Keeps a subject row" means the one opus slice's prediction comes from the rubric's subject rows: concurrency, security, migration, novel architecture or cross-app coordination (`commands/effort.md:53-57`).  A size-only opus prediction fails the rule.

- Step 3's closing note says the outer session then runs a single `/ptp:plan` (`commands/plan-multiple.md:170`).  That is wrong under the input, whose fallback keeps the plan (owned by `0103_01`).  So the note now points at *Beat 2's return* instead of restating it.

- The project rule to bump versions on every change (`CLAUDE.md`) is met once per epic by `0103_05_opus-recut-docs-release`, the only slice that touches versions.
