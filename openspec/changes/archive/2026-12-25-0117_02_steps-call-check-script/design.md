## Decisions

**Each rule has one owner, and other files point to it.**

| Rule | Owner |
|---|---|
| plan order and plan fallbacks | `commands/plan.md` |
| review order and review fallbacks | `commands/review-plan.md`, *Order of the pass* |
| how the loop reads sizes | `references/bounded-review.md` |

`commands/codex-review-plan.md` repeats the review fallbacks in short form, as it repeats the rubric today, because it stands alone.

**`skills/ptp-review-loop/SKILL.md` must not grow.**  It holds 9,870 of 10,000 allowed words.  Each edit there replaces text.

**`/ptp:plan` keeps six steps.**  Other files cite "steps 2–6".  Step 4 becomes the writing of `effort.md`, and step 5 becomes the check.  After each validation fix or trim, step 5 runs again.  When that edit changed `tasks.md` or the set of spec files, step 4 runs first, so `effort.md` is never scored on old tasks.

**Word-count rows raise no review finding.**  On a legacy change the linter is silent, so a reviewer sees no sizes today.  If rows counted as findings, every review of an older change would get new ones.

**After a trim the loop only measures.**  For an artifact, the extra review that follows starts with a full check, so a validation here would run twice on the same text.

## Interfaces

These are the only calls.  `<root>` is the resolved workspace root.

| Where | Call | Reads |
|---|---|---|
| plan step 5, each artifact review pass, step (h) for `artifact` | `node scripts/ptp-check.js --workspace <root> --change <id>` | validation, lint, rows |
| step (h) for `brainstorm`, and after any trim | `node scripts/ptp-check.js --workspace <root> --change <id> --sizes-only` | rows |
| the same, for a file under `openspec/brainstorms/` | `node scripts/ptp-check.js --workspace <root> --path <file> --sizes-only` | rows |

For a brainstorm, `<id>` names the folder that holds the file, which can be an epic container.

**Rows and documents.**  `specs (sum)` is the document `specs`.  The other rows use the file name.  The loop records only the documents its kind owns, so it ignores `tldr.md` always and `brainstorm.md` for `artifact`.  A row that says `soft` has no keyed budget.

**What the callers rely on.**  They read the printed lines, not the exit code.

## Failure behavior

| Missing from the output | Plan | Review pass | Step (h) and trim |
|---|---|---|---|
| validation result | validate directly | validate directly | step (h) for `artifact` validates directly |
| lint result | one line in the report | non-blocking note | nothing |
| a row for a file that exists | nothing | nothing | the loop counts the words |

A `validate:` or `lint:` line that says `could not run` is a missing result, and a row that says `unreadable` is a missing row.  A `lint: skipped` line is a result.

A validation result that the caller gets directly goes into the Codex prompt beside the check output.

A failed validation is not a missing one.  Plan fixes the errors and checks again.  A review reports blocking condition 1.  Step (h) records it and goes on.

A plan run whose direct validation also cannot run has not passed, so it writes no `plan-run` record.

## Checks

These checks must hold.  Where a text has a space, the file may have a line break, so the pattern uses `\s+`.

`scripts/ptp-apply-role-tests.js`, in one block marked `0117_02`:

| File | Kind | Text |
|---|---|---|
| the plan, review-plan and codex-review-plan commands | requires | the check call with `<resolved workspace root>` and `<change-id>` |
| the same three | requires | `no validation result` |
| the same three | forbids | `ptp-compact-lint.js` |
| `commands/plan.md` | requires | ``Write `effort.md` ``, then `ptp-check.js`, then `plan-run.json` |
| `commands/review-plan.md` and `commands/codex-review-plan.md` | requires | `word-count row`, then `no finding` within 200 characters |
| `commands/review-plan-full.md` | requires | ``Per-iteration verification is one `scripts/ptp-check.js` run`` |
| `authoring-run-records.md` | requires | ``artifacts, `effort.md`, check, `plan-run.json`, report`` |

`skills/ptp-review-loop/behavior-tests.md`:

| Id | File | Text |
|---|---|---|
| `check-call-main-pass` | `SKILL.md` | `ptp-check.js` on the `ptp` / `artifact` line |
| `check-call-codex-pass` | `SKILL.md` | `ptp-check.js` on the `codex` / `artifact` line |
| `check-call-verify` | `SKILL.md` | `ptp-check.js` on the `kind=artifact` line of step (h) |
| `check-sizes-from-rows` | `bounded-review.md` | `ptp-check.js`, then `counts the words itself` |
| `check-sizes-only-brainstorm` | `bounded-review.md` | `--sizes-only` |
| `check-sizes-only-trim` | `size-repair.md` | `measures again`, then `--sizes-only` on the same line |
