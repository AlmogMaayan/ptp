## Decision

Add one script, `scripts/ptp-check.js --workspace <root> --change <id>`.  In that root it runs `npx -y openspec validate <id> --strict`, then the compact linter, then prints one word-count row per file.  When validation fails, its errors follow the `validate:` line.

```
validate: pass
lint: high=1 medium=0 low=0
high BUDGET_EXCEEDED tasks.md — ...
proposal.md    312/400   88 left
tasks.md       655/600   55 over   9 checkboxes, longest 48/60
specs (sum)    540/1200  660 left  a 300, b 240
```

The script reuses the linter's word counting and adds none of its own.  Today the linter runs itself when loaded (`scripts/ptp-compact-lint.js:846`) and prints a count only for an over-budget file (`:689`).

The rows print even when the linter skips a change as legacy, the normal case: only 3 of 38 December stories have the `.openspec.yaml` that turns it on.

These steps switch to it:

- `commands/plan.md` steps 4 and 5, as one call after `effort.md` is written.  The order in `authoring-run-records.md` changes too.
- `commands/review-plan.md`, `commands/codex-review-plan.md` and `commands/review-plan-full.md`.
- The review loop: the artifact review pass, step (h) verify and size measurement, and the measurement after a size trim.

## Alternatives

- Join the two commands in one shell line — rejected: it gives no counts.
- Put validation inside the linter — rejected: that report starts no subprocess (`scripts/ptp-compact-lint.js:18`).
- Only add counts to the linter — rejected: validate stays a separate call.
- A `/ptp:check` slash command — rejected: it loads more prompt text.

## Assumptions

- Exit codes: `0` validation passed, `1` it failed, `2` it could not run, a failed `npx` launch included.  Lint findings, a lint failure and overruns never change it.
- Only when the output has no validation result does the caller validate directly.  Missing lint stays a note.  When sizes are missing, the review loop counts words itself.
- A sizes-only mode serves brainstorm reviews, epic containers and the measurement after a trim; it validates and lints nothing.  It also takes a general brainstorm's path.
- The review loop takes sizes from the rows and keeps both breach rules.  Rows for soft budgets (`brainstorm.md`, `tldr.md`) say `soft`: only the growth rule applies to `brainstorm.md`, and `tldr.md` stays outside the size check.
- In the plan step only a keyed overrun the linter reports binds, as today; legacy rows are information.
- Codex still runs nothing; the caller inlines the output.
- Steps that only validate stay as they are: apply, code review, `review-fix`, narrow recheck, status, archive and backlog.
- The specs `compactness-linter`, `compact-writers`, `review-loop` and `workspace` change with this.
- This epic ships as its own version.
