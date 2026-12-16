# TLDR — 0014_02_review-completion-markers

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md / design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Have the write-capable review loops stamp a small durable `reviews/<kind>.json` convergence marker (converged vs cap-reached, reviewers, iterations, timestamp) at their terminal states, and upgrade `/ptp:status` to prefer that marker for its two review columns — falling back to `0014_01`'s inferred value when absent.

## What changes

- `ptp-review-loop` writes a per-kind marker under `openspec/changes/<id>/reviews/` at both terminal states: `DONE`→`converged`, `ITERATION CAP REACHED`→`cap-reached` (for `kind` brainstorm/artifact; `code` writes none). Marker records `kind`, `terminalState`, `reviewers`, `iterations`, `timestamp`; last-write-wins.
- The `-full` orchestrators write a combined marker (reviewers = union of phases that ran; terminalState = last phase that ran).
- The seven write-capable review commands (`-full`/`-loop` families + `review-fix`) surface the marker; the two read-only audit commands (`review-brainstorm`, `review-plan`) stamp nothing.
- `/ptp:status` prefers the marker for the brainstorm-review and plan-review rows (distinguishing converged vs cap-reached) and falls back to `0014_01`'s inferred / not-tracked value when the marker is absent or malformed — reading only, never writing.
- Markers live in `reviews/` (sibling to `specs/`) so they do not break `openspec validate --strict` or archive (to be empirically verified during implementation).

## Surface area

- **Files:**
  - `skills/ptp-review-loop/SKILL.md` — modified — write the per-kind marker at the `DONE` and `ITERATION CAP REACHED` terminal states (additive; `code` excluded).
  - `skills/ptp-review-brainstorm-full/SKILL.md` — modified — write the combined `reviews/brainstorm.json` after both phases resolve.
  - `skills/ptp-review-plan-full/SKILL.md` (or `commands/review-plan-full.md` if no dedicated skill) — modified — write the combined `reviews/plan.json`.
  - `commands/review-loop.md`, `commands/codex-review-loop.md` — modified — note: code loop writes no marker.
  - `commands/review-plan-loop.md`, `commands/codex-review-plan-loop.md` — modified — note: stamps `reviews/plan.json`.
  - `commands/review-brainstorm-full.md`, `commands/review-plan-full.md` — modified — note: stamps combined marker.
  - `commands/review-fix.md` — modified — note: stamps marker for the fixed review's kind/reviewer.
  - `commands/status.md` — modified — prefer the marker for the two review rows, fall back to `0014_01`'s inferred value.
  - `commands/review-brainstorm.md`, `commands/review-plan.md` — unchanged (asserted read-only; stamp nothing).
  - `openspec/changes/0014_02_review-completion-markers/specs/review-loop/spec.md` — added (delta) — ADD the marker-write requirement.
  - `openspec/changes/0014_02_review-completion-markers/specs/status/spec.md` — added (delta) — MODIFY the `status` review-row requirement (depends on `0014_01`).
- **Classes / components:** None.
- **Methods / functions:** None.
- **Models / data:** The `reviews/<kind>.json` marker schema — `{ kind, terminalState, reviewers[], iterations, timestamp }` — under `openspec/changes/<id>/reviews/`.
