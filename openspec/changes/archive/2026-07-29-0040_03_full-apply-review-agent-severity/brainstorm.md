# Brainstorm — 0040_03_full-apply-review-agent-severity

Autonomous brainstorm (run inside `/ptp:plan` as a `/ptp:plan-multiple` slice member). No clarifying
questions were asked; every ambiguity is resolved below and recorded under *Assumptions*.

## Context

Epic 0040 adds a `review.minSeverity` floor so review loops stop burning iterations auto-fixing
cosmetic findings.

- **0040_01** defines the config key `review.minSeverity` (`low | medium | high | critical`, default
  `low`), registers it in the `/ptp:config` parameter registry, and specifies a strict writer /
  forgiving layered reader (global `~/.claude/ptp/config.json` then project
  `<repo>/.claude/ptp/config.json`) mirroring `review.maxIterations`.
- **0040_02** teaches the shared `ptp-review-loop` skill to honor it: step (c) splits into
  (c1) manual-check drop and (c2) severity partition; below-threshold findings are reported but never
  confirmed, fixed, rejected, or counted toward convergence; three mandatory reporting surfaces; the
  `reviews/*.json` marker gains `minSeverity` (absent-means-`low`) and the `deferMarker` return
  payload grows a `minSeverity` member.

The gap this slice closes: **`agents/ptp-review.md`** — the subagent that `workflows/ptp-full-apply.js`
spawns per story for the code-review phase — does **not** delegate to `ptp-review-loop`. It *restates*
the two-phase loop inline in its own system prompt (Preconditions + "Phase 1" + "Phase 2" +
"Hard rules"). It references the shared skill only for `MAX_ITERATIONS` resolution. So 0040_02's
change did not reach it: today a `/ptp:full` or `/ptp:full-apply` run would still auto-fix every Low
finding even in a repo configured with `review.minSeverity = critical` — the same change reviewed
through `/ptp:review-full` and through the workflow would behave differently.

## Options considered

### Option A — make the agent delegate to `ptp-review-loop` instead of restating the loop

Rewrite `agents/ptp-review.md` to invoke the shared skill (it has the `Skill` tool) for each phase,
deleting the inline restatement.

- **Pro:** removes the duplication permanently; future loop changes propagate for free.
- **Con:** a large behavioral refactor of the one agent the whole `/ptp:full` pipeline depends on, in
  a slice whose job is a one-key threshold. The inline restatement is not accidental: the agent runs
  `kind = code` with workflow-specific terminal states (`BOTH_PHASES_DONE` / `PHASE1_CAP` /
  `PHASE2_CAP`), a schema-constrained JSON return, no marker write, and a telemetry-run-id protocol —
  none of which the shared skill's terminal contract expresses. Delegation would need a translation
  layer that is itself new surface area.
- **Con:** blast radius lands squarely on the workflow gate (`review.terminalState !==
  'BOTH_PHASES_DONE'` halts the entire run).
- **Rejected** — right idea, wrong slice. Recorded as a follow-up candidate.

### Option B — mirror 0040_02's partition inline in the agent (chosen)

Add a `MIN_SEVERITY` precondition bullet next to the existing `MAX_ITERATIONS` bullet, split the
agent's existing "Filter" bullet into the same c1-then-c2 two-part filter, scope confirm/fix/terminate
to in-scope findings, and return the effective threshold.

- **Pro:** exact parity with 0040_02 by construction — same resolution, same ordering, same fail-safe,
  same never-silently-drop guarantee.
- **Pro:** additive to the agent's prose; the terminal-state enum, the JSON shape's existing fields,
  and the workflow gate are untouched.
- **Con:** keeps (and slightly grows) the duplication the agent already carries. Mitigated by having
  every added clause point at `ptp-review-loop` as the normative source, exactly as the existing
  `MAX_ITERATIONS` bullet does.
- **Chosen.**

### Option C — have the workflow resolve the threshold and inject it into the agent prompt

`workflows/ptp-full-apply.js` reads config and appends a `Minimum severity: high` prompt line.

- **Con:** structurally impossible as written. The workflow sandbox injects only `agent()`, `log()`,
  and `args` — no filesystem access at all. This is the documented reason the telemetry gate lives
  outside the script (see the long comment at `workflows/ptp-full-apply.js:30-39`).
- **Con:** even routed through the launching skill as an arg, it would create a *second* resolution
  path that could disagree with the agent's own — the precise divergence this slice exists to remove.
- **Rejected.**

## Reporting surface — where does the agent's "never silently drop" guarantee live?

0040_02 mandates three surfaces (loop-start line, per-iteration count, terminal report section). The
workflow agent has no user-visible narration: its **entire final message is the JSON object**, and its
free-text channel is the single `notes` field.

- Considered: adding a `belowThreshold` integer to the returned schema. Rejected as scope creep — the
  slice brief says add `minSeverity` alongside the existing fields, and a bare count without the
  finding text is the least useful half of 0040_02's contract.
- Chosen: the returned `minSeverity` field carries the machine-readable threshold, and `notes` carries
  the human-readable `Below threshold — not blocking convergence (minSeverity = …)` listing, sourced
  from each phase's last completed review pass, rendering `None` when empty. `notes` is already the
  agent's established non-silent channel — it is how the Codex mode-skip is surfaced today, and
  `ptp-full-apply`'s terminal report already promises to surface a `notes` line so a skip is
  "never silent at the run level".

## Assumptions

1. **0040_01 and 0040_02 land first.** This slice consumes their resolved contract verbatim and edits
   neither their files nor 0040_04's.
2. **`kind = code` writes no marker** (0040_02, unchanged). So this slice has no marker work — the
   agent's only durable outputs are its inline code fixes and its returned JSON.
3. **The Codex phase still reviews at all severities.** The partition is applied by the agent to the
   findings a reviewer returns, never by instructing the reviewer to withhold low-severity findings —
   otherwise the below-threshold bucket could not be reported at all.
4. **The workflow gate keeps its exact current semantics.** `BOTH_PHASES_DONE` remains gate-success
   whatever threshold produced it; no new halt condition is introduced.
5. **`minSeverity` is optional in `REVIEW_SCHEMA`.** Absence reads as `low`, matching 0040_02's
   absent-means-`low` convention for the marker.
