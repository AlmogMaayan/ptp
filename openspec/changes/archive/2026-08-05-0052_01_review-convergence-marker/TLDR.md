# TLDR — 0052_01_review-convergence-marker

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Code reviews now leave a durable, content-fingerprinted `reviews/code.json` marker,
so `/ptp:backlog-continue` can prove a `/ptp:review-full` it would re-run is redundant and skip it —
and re-runs it the instant anything reviewable has changed.

## What changes

- `ptp-review-loop` starts writing a marker for `kind = code` (it was the one kind that wrote none),
  at `openspec/changes/<id>/reviews/code.json`, next to the existing `plan.json` / `brainstorm.json` /
  `prd.json`.
- The code marker adds two fields: `gateState` (so a Codex mode-skip is never flattened into a
  both-phases run) and `fingerprint` — a sha256 over the merge-base working-tree diff, the untracked
  files, and direct hashes of `tasks.md` / `proposal.md` / `design.md` / `specs/**/spec.md`.
- `/ptp:review-full` and the `ptp-review` workflow agent perform one combined marker write per run,
  exactly the way `/ptp:review-plan-full` already writes `reviews/plan.json`.
- `/ptp:backlog-continue`'s bare flow rewrites step 4 into a two-branch review gate whose first branch
  (nicknamed *step 4a*) is a marker check, placed *after* its checkbox flip, that skips
  `review-full` only when the marker exists, converged, and its fingerprint still recomputes to the same
  value at a severity floor at least as strict as the current one. Anything else runs the review.
- `/ptp:archive`'s review-clean confirmation gains a marker-evidence form for a skipped prefix; it is
  still asked, never auto-answered.

## Surface area

**Files**
- `skills/ptp-review-loop/SKILL.md` — modified — defines the code marker, the fingerprint, and the skip predicate.
- `commands/review-full.md` — modified — defers both phases and performs the one combined write.
- `agents/ptp-review.md` — modified — same write on the `/ptp:full-apply` workflow path.
- `commands/review-loop.md`, `commands/codex-review-loop.md` — modified — now stamp a marker instead of none.
- `commands/review-fix.md` — modified — still writes no code marker, for a stated reason.
- `skills/ptp-backlog-continue/SKILL.md` — modified — the step-4a skip check, evidence, and report rules.
- `commands/backlog-continue.md` — modified — one-line mirror of the conditional review.
- `skills/ptp-full-apply/SKILL.md` — modified — one sentence noting the marker each story leaves.
- `openspec/changes/0052_01_review-convergence-marker/specs/{review-loop,backlog-continue}/spec.md` — added — the spec deltas.

**Classes / components** — None.

**Methods / functions** — None (no executable code changes; `workflows/*.js` is untouched).

**Models / data**
- `reviews/code.json` — added — the code review-convergence marker: `kind`, `terminalState`, `gateState`,
  `reviewers`, `iterations`, `minSeverity`, `timestamp`, `fingerprint{version, algorithm, value, inputs}`.
