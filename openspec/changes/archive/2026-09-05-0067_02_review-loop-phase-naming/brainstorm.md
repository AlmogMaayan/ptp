## Decision

State once, in `skills/ptp-review-loop/SKILL.md`, that the loop's `reviewer` input names the
**review dispatch that runs the pass** — `ptp` = the in-session PTP/Claude review dispatch, `codex`
= the read-only `codex exec` review dispatch — and **not** "the main phase." Today the input row
(`skills/ptp-review-loop/SKILL.md:56`) claims "`ptp` names the main phase in either `roles.main`
direction; it is a phase, not an agent," yet every `-full` orchestrator passes the dispatch of the
agent playing that phase's role — e.g. `commands/review-full.md:53` passes `reviewer = codex` for
Phase 1 (the main phase) when `roles.main=codex`. So `ptp` does not name the main phase in the codex
direction; the value names the dispatch. Re-point the input row and the step (b) dispatch prose
(`skills/ptp-review-loop/SKILL.md:477`) to that single rule, and have the orchestrators and
`agents/ptp-review.md` reference it instead of restating a "main phase"/"reviewer phase" framing.
Text-consistency only: step (b) already keys dispatch on `(kind, reviewer)` with `ptp`/`codex` bullets,
so no loop behavior, convergence, marker, or tally changes and the `roles.main=claude` direction stays
byte-identical.

## Alternatives

- Redefine the input the other way — keep "names the main phase" and make orchestrators always pass
  `reviewer = ptp` for Phase 1 — rejected: that would change what the loop dispatches to when
  `roles.main=codex` (Phase 1 must run the codex dispatch), a real behavior change, and it contradicts
  the direction-agnostic standalone `-loop` table (`/ptp:review-loop → reviewer=ptp`,
  `/ptp:codex-review-loop → reviewer=codex`).
- Rename the input from `reviewer` to `dispatch` — rejected: renaming the key ripples through every
  caller and the marker/return contracts for no behavior gain; the contradiction is in the gloss, not
  the key name.

## Assumptions

- The marker `reviewers` field (`skills/ptp-review-loop/SKILL.md` **## Review-convergence marker**;
  `openspec/specs/review-loop/spec.md` lines 307-308; `superpowers-migration` spec) is a **separate**
  concern that names the phases-by-skill-set that ran and is explicitly out of scope — left unchanged,
  so the fix must not create a new contradiction with it. Basis: task scope says "no marker change."
- The step (b) dispatch bullets and the standalone `-loop` command table already treat `ptp`/`codex`
  as the dispatch selector, so the fix aligns the prose to existing behavior rather than altering it.
  Basis: `skills/ptp-review-loop/SKILL.md:22-28,477-494`.
