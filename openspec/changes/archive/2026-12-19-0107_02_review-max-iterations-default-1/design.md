## Decisions

The `review-loop` requirement "Review-loop iteration cap resolved from layered config" and the `config` requirement "review.maxIterations value selection is positive-integer-validated" are each REMOVED and re-ADDED under a new name.  A MODIFIED delta cannot work here: it must keep every scenario title, and three titles name the old default 5 (`openspec/specs/review-loop/spec.md:24`, `:42`, `openspec/specs/config/spec.md:246`).  The new requirements keep numbers out of their names and scenario titles, so the next default change can be a plain MODIFIED delta.

Slice `0107_01_review-loop-fix-check` modifies the same `review-loop` requirement and archives first.  This slice's REMOVED then drops slice 1's version, so the ADDED requirement carries slice 1's fix-check paragraph and scenarios word for word, and differs only in the default lines and the renamed titles.  Slice 1's landed wording is the source of truth: if it changes before archive, task 1.2 re-syncs these lines.

The cap hard rule in `skills/ptp-review-loop/SKILL.md` (today `:802`) is reworded by slice 1.  This slice changes only its `default 5` to `default 1` and keeps the rest of slice 1's text.

## Invariants

- This slice is applied and archived only after slice 1.  Archived first, it would leave slice 1's MODIFIED delta naming a requirement that no longer exists.
- The `run-at-model` requirement names the cap's owner instead of a number, so a later default change edits no `run-at-model` text.
