# TLDR — 0040_02_review-loop-severity-threshold

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Make the shared `ptp-review-loop` protocol converge on findings at or above a
configurable `review.minSeverity` floor, reporting everything below it as explicitly non-blocking
rather than auto-fixing it.

## What changes

- The loop resolves `review.minSeverity` (`low` | `medium` | `high` | `critical`, default `low`) from
  layered ptp config once per run, mirroring how it already resolves `review.maxIterations`.
- Findings below the threshold are partitioned out of convergence: not confirmed, not auto-fixed, not
  counted — but always reported, labeled `below threshold` and `unconfirmed`.
- The durable per-kind review-convergence marker records the effective threshold as a new
  `minSeverity` field (absent means `low`; `kind = code` still writes no marker).
- Prose in five `-loop` commands, the loop skill, the four `-full` orchestrators, `skills/ptp/SKILL.md`
  and `README.md` stops promising "all severities".
- Default behavior is unchanged where it counts: at `low` everything stays in scope, so what gets
  confirmed, fixed, and counted toward convergence is exactly as today. The new reporting surfaces
  (loop-start line, zero below-threshold count, terminal `None` section) and the marker field are
  additive.

## Surface area

**Files**
- `skills/ptp-review-loop/SKILL.md` — modified — the loop protocol itself: resolution, step (c)
  partition, reporting, marker field, description.
- `commands/review-loop.md` — modified — description + body severity wording.
- `commands/codex-review-loop.md` — modified — description + body severity wording.
- `commands/review-plan-loop.md` — modified — description + body severity wording.
- `commands/codex-review-plan-loop.md` — modified — description + body severity wording.
- `commands/codex-review-prd-loop.md` — modified — description + body severity wording.
- `commands/review-full.md` — modified — one clarifying convergence clause.
- `commands/review-plan-full.md` — modified — convergence clause + `minSeverity` in the deferred
  payload and combined-marker-write field list.
- `commands/review-brainstorm-full.md` — modified — one clarifying convergence clause.
- `commands/review-prd-full.md` — modified — one clarifying convergence clause.
- `skills/ptp-review-brainstorm-full/SKILL.md` — modified — convergence clause + `minSeverity` in the
  deferred payload and combined-marker-write field list.
- `skills/ptp-review-prd-full/SKILL.md` — modified — convergence clause + `minSeverity` in the
  deferred payload and combined-marker-write field list.
- `commands/review-fix.md` — modified — one additive `minSeverity` = `low` bullet in its Step 7
  marker-field mapping; its severity-filtering prose is untouched.
- `skills/ptp/SKILL.md` — modified — "Loop alternatives" paragraph.
- `README.md` — modified — the `/ptp:review-loop` bullet only.
- `openspec/changes/0040_02_review-loop-severity-threshold/specs/review-loop/spec.md` — added — one
  ADDED and one MODIFIED requirement.

**Classes / components**
None.

**Methods / functions**
None.

**Models / data**
- Review-convergence marker JSON (`openspec/changes/<id>/reviews/{brainstorm,plan,prd}.json`) — gains
  the additive `minSeverity` string field; absent is read as `"low"`.
- The `deferMarker = true` terminal-outcome payload returned to a `-full` orchestrator — gains
  `minSeverity` alongside `terminalState` / `reviewer` / `iterations`.
