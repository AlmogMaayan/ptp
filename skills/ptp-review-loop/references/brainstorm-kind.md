# The brainstorm kind

Loaded by `skills/ptp-review-loop/SKILL.md` when `kind = brainstorm`. The subject is a change's `brainstorm.md`. Follow `SKILL.md` except where this file says otherwise.

## Precondition

The caller verifies that `openspec/changes/<change-id>/` exists, and redirects to `/ptp:brainstorm` if it is missing. That stage creates the folder; a `/ptp:plan` redirect would skip the brainstorm. A missing `brainstorm.md` is **not** an abort precondition: the review pass reports it.

## Review pass (step (b))

Both reviewers use the rubric of `ptp-review-brainstorm`, never re-authored here.

- `ptp`: run that rubric inline over the located `brainstorm.md`: its sufficiency checks, decision-quality checks A-D, blocking list and classification, exactly as that skill defines them.
- `codex`: run the `codex-review-plan.md` closed-book protocol inline, **retargeted to `brainstorm.md`** and with **no** check run or `openspec validate`. Read `brainstorm.md` and any cited context yourself. Build one self-contained prompt with the rubric as the audit instructions, and pipe it to `codex exec -s read-only` over stdin.

**Required set of a Codex payload.** Inline exactly the required set: `brainstorm.md` and the cited source excerpts, and no `openspec validate` result.

**Scout map.** When this run's own prompt carries a scout map (`ptp-run-at-model` part (i)), inline it verbatim under its `Scout map — INDEX, NOT EVIDENCE` header on every iteration: prompt context outside the required set, never a finding's evidence. With no map the payload is unchanged.

**Missing `brainstorm.md`.** Either reviewer's pass records it as a Critical "no brainstorm to review" finding. Build no Codex prompt over an absent file. No fix can solve it: it has nothing to edit and stays unfixed, and the iteration cap is the backstop.

## Fix (step (g2))

Make minimal targeted edits to `brainstorm.md`. **Never** regenerate the brainstorm via `/ptp:brainstorm`. Corrections only (add a missing option, expand a thin tradeoff, document a missing assumption), not re-fabrication.

## Verify (step (h))

Run **no** `openspec validate`, neither here nor for Codex: a brainstorm precedes any proposal or spec, so there is nothing to validate. Record `verify = N/A (brainstorm precedes any spec)` in `per_iteration_summary`.

## Finding key

```
key = {
  artifact_filename: "brainstorm.md",
  section_heading:   nearest enclosing ## / ### heading text,
  summary:           finding_one_line_description[:60]
}
```

The key has no line number, because lines move after edits. The missing-file finding has no heading, so its `section_heading` is `"<missing file>"` and its `summary` is constant. It then matches itself across iterations until the cap.

## At a terminal state

**Next command at `DONE`:** `/ptp:plan <change-id>`: the brainstorm is sound, so the OpenSpec artifacts come next. Recommend it to the user, never invoke it.

**The marker** is `stages/brainstorm.json`: pass `--kind brainstorm`. The status "brainstorm review" column reads it.
