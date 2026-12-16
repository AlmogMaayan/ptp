# TLDR — 0034_03_full-plan-fanout

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Run `/ptp:full-plan`'s per-slice plan reviews concurrently and move the
convergence gate from "stop at the first failure" to "join everything, then gate" on the parallel
path — without loosening the rule that no code is applied from a plan that did not converge.

## What changes

- `/ptp:full-plan` step 2 and `ptp-full` Phase A fan out their per-slice `review-plan-full` runs
  under the `ptp-parallel-fanout` contract, capped by `parallel.maxConcurrency`.
- Fail-fast is given up **only on the parallel path**; the serial path keeps it, because there
  stopping early is still possible and free.
- The gate's decision rule stays identical on both paths — every slice must be green — so a
  non-converged slice still blocks `/ptp:full` from ever entering the apply phase.
- One `parallel:on|off` token now governs both fan-outs: `/ptp:full-plan` parses and strips it once
  and threads the resolved posture into the delegated `/ptp:plan-multiple`.
- `/ptp:full-plan` takes its slice ids and scopes from `/ptp:plan-multiple`'s step-6 report instead
  of re-deriving them — not from that command's internal `PLAN-MULTIPLE-*` beat sentinels.
- The plan-review report is sorted by change id and keeps a Codex-mode-skipped slice visibly
  distinct. On the parallel path it lists every slice's outcome; on the serial fail-fast path it
  lists the slices actually reviewed, up to and including the first non-green one.
- Because fan-out removes the serial path's guarantee that a dependent slice is reviewed *after* its
  dependencies were fixed, the parallel path adds a **post-join cross-slice recheck** before the
  gate: a single ascending walk that re-reviews any slice whose dependency was fixed, and marks a
  rechecked slice dirty if that pass fixed anything — so drift propagates transitively, in one pass.
- `/ptp:full` also parses and strips `parallel:` and threads the posture into its Phase A, because
  Phase A forwards the request text to `plan-multiple`, which parses the token itself.
- The apply phase is untouched and stays strictly serial.

## Surface area

**Files**
- `commands/full-plan.md` — modified — token parsing and threading, structured-list consumption, the parallel path, the two-path gate, and the report rules.
- `skills/ptp-full/SKILL.md` — modified — Phase A only: the same changes, a `parallel` input beside `fast`, plus the Phase-B block restated over the rechecked joined set.
- `commands/full.md` — modified — parses and strips `parallel:` in its outer session and threads the resolved posture into `ptp-full`; nothing else.
- `commands/plan-multiple.md` — modified — two clauses only: accept a pre-resolved parallel posture instead of re-parsing, and expose slice ids + one-line scopes in the step-6 report for an orchestrating caller.
- `openspec/changes/0034_03_full-plan-fanout/specs/full-plan/spec.md` — added — new capability covering the fan-out, the gate, token threading, list consumption, reporting, and the apply-phase exclusion.
- `openspec/changes/0034_03_full-plan-fanout/specs/plan-multiple/spec.md` — added — two MODIFIED deltas over 0034_02 (the fan-out requirement, giving a single three-level parallel-decision precedence of supplied posture → token → `parallel.mode`; and the three-beats requirement, so beat 1 skips its token parse when a posture was supplied), plus one ADDED requirement that the step-6 report exposes slice ids + scopes to an orchestrating caller.
- `README.md` — modified — `parallel.mode` consumer list and a version-history entry.
- `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — modified — patch version bump.

**Classes / components**
- None — no new skill or command; `ptp-parallel-fanout` is consumed, not modified.

**Methods / functions**
- None.

**Models / data**
- Pre-resolved parallel posture — added — an explicit boolean input `/ptp:full-plan` hands to the
  delegated `/ptp:plan-multiple` in place of the stripped token.
