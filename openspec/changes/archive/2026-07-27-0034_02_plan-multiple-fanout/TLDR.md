# TLDR — 0034_02_plan-multiple-fanout

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Split `/ptp:plan-multiple` into three beats so the per-slice `/ptp:plan` runs
happen in the outer session, where they can run concurrently — turning an N-slice epic's planning
stage from N sequential `opus.high` runs into roughly one.

## What changes

- `/ptp:plan-multiple` becomes three beats: outer-session setup and gate → one `opus.high` main run
  that decomposes and returns an ordered slice list → outer-session fan-out, join, verify, report.
- The per-slice planning loop moves out of the subagent (where the one-level Agent nesting rule
  pinned it) and into the outer session.
- First consumer of the `ptp-parallel-fanout` contract: asserts the four safety conditions, honors
  `parallel.mode` and the `parallel:on|off` token, caps concurrency at `parallel.maxConcurrency`.
- New strict handoff format between beats, with an unparseable return — or a "split" of fewer than
  two slices — treated as a refusal. The no-split fallback returns before the monolith is deleted.
- The report is sorted by change id, does not vary with member completion order, and lists every
  member's outcome, so a partial run is never reported as success.
- Default stays serial (`parallel.mode` ships `off`), producing the same slices, artifacts, and
  report as today.

## Surface area

**Files**
- `commands/plan-multiple.md` — modified — the three-beat restructure, token parsing, fan-out, and report rules.
- `openspec/changes/0034_02_plan-multiple-fanout/specs/plan-multiple/spec.md` — added — four new requirements covering the beats, the handoff, the fan-out adoption, and deterministic reporting.
- `README.md` — modified — version-history entry and a note that `/ptp:plan-multiple` is the first consumer of `parallel.mode`.
- `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — modified — patch version bump.
- `skills/ptp-parallel-fanout/SKILL.md` — possibly modified — at most one provenance sentence, if
  `0034_01` phrased its "no consumer yet" statement in the present tense. The contract itself is
  consumed, never redefined.

**Classes / components**
- None — no new skill or command; `ptp-parallel-fanout` is consumed, not modified.

**Methods / functions**
- None.

**Models / data**
- Beat-2 → beat-3 handoff payload — added — a `PLAN-MULTIPLE-SLICES` / `PLAN-MULTIPLE-FALLBACK`
  sentinel block carrying, per slice, the change id, its dependencies, and a single-line scope.
