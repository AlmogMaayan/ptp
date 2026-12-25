# The artifact kind

Loaded by `skills/ptp-review-loop/SKILL.md` when `kind = artifact`. The subject is a change's planning artifacts. Follow `SKILL.md` except where this file says otherwise.

## Precondition

The caller verifies that `openspec/changes/<change-id>/` exists, and redirects to `/ptp:plan` if it is missing.

## Review pass (step (b))

Both reviewers use the rubric authored in `commands/review-plan.md`, referenced and never re-authored: its exhaustive eight-condition block-list and its closed must-not-require list.

- `ptp`: run that rubric inline, its `tasks.md` quality condition with the banned-manual-task check included, in that file's order and with its fallbacks: one `scripts/ptp-check.js` run (validation, lint, sizes), then exactly one model review pass emitting all of the iteration's findings at once.
- `codex`: run the `codex-review-plan.md` closed-book protocol inline. Read the review inputs, run `scripts/ptp-check.js` once with that command's fallbacks, and collect cited source excerpts, all yourself. Build one self-contained prompt carrying the block-list, the must-not-require list, the banned-manual-task check and the whole check output as authoritative text, and pipe it to `codex exec -s read-only` over stdin.

The required set of a Codex payload is exactly: `proposal.md`, `design.md` when present, `tasks.md`, `specs/**/spec.md`, the whole authoritative check output (with any validation result fetched directly), and the cited source excerpts.

**Disputed decision.** `brainstorm.md` is not in that set. When an iteration carries an open finding that disputes where a decision came from, inline it for **that iteration only**: it is then part of the **effective** required set, so carrying it is required (per `commands/codex-review-plan.md`). Once the finding is fixed or rejected, the next iteration's prompt carries the fixed set alone again.

## Fix (step (g2))

Make minimal targeted edits to the affected artifact(s). **Never** regenerate artifacts via `/ptp:plan`. Corrections only (fix a wrong section, add a missing scenario, fill a thin block), not re-fabrication.

## Verify (step (h))

One `scripts/ptp-check.js` run gives validation and sizes, with the validation fallback of `commands/review-plan.md`.

## Finding key

```
key = {
  artifact_filename: basename of the artifact file (e.g. "proposal.md", "spec.md"),
  section_heading:   nearest enclosing ## / ### heading text,
  summary:           finding_one_line_description[:60]
}
```

The key has no line number, because lines move after edits.

## At a terminal state

**Next command at `DONE`:** `/ptp:apply <change-id>` if not yet implemented; `/ptp:review-plan <change-id>` for a post-apply artifact check. Recommend it to the user, never invoke it.

**The marker** is `stages/plan.json`: pass `--kind plan`. The status "plan review" column reads it.
