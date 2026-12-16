# TLDR — 0040_03_full-apply-review-agent-severity

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Teach the reviewer agent that `/ptp:full-apply`'s workflow spawns per story to honor
the `review.minSeverity` floor the shared review loop already honors, so the workflow path and the
interactive `/ptp:review-full` path converge on the same findings.

## What changes

- `agents/ptp-review.md` resolves `review.minSeverity` (default `low`) once per run and applies the same
  severity partition 0040_02 gave the shared loop — manual-check drop first, then the partition; only
  at-or-above-threshold findings are confirmed, fixed, and counted toward convergence.
- Below-threshold findings are reported, never fixed, never rejected, never counted — and never silently
  dropped: they are listed in the agent's `notes` with severity labels and an `(unconfirmed)` marker, or
  the literal word `None`.
- The agent's returned JSON gains `minSeverity`; `workflows/ptp-full-apply.js` declares it as an optional
  string in `REVIEW_SCHEMA` so it survives the structured-output boundary.
- `/ptp:full-apply`'s per-story outcome table shows each story's threshold, so a reader can tell whether
  `converged` meant "clean everywhere" or "clean above the floor".
- Nothing about the `terminalState` enum, the `BOTH_PHASES_DONE` gate, the halt semantics, or the
  three-bucket report membership changes. At the default `low`, what the reviewer *does* is identical to
  today; what it *reports* gains the threshold field and a `None` below-threshold line on every run.

## Surface area

**Files**
- `agents/ptp-review.md` — modified — resolves `MIN_SEVERITY`, partitions findings by severity in both
  phases, returns and reports the effective threshold.
- `workflows/ptp-full-apply.js` — modified — `REVIEW_SCHEMA` declares the optional `minSeverity` string.
- `skills/ptp-full-apply/SKILL.md` — modified — the per-story outcome table surfaces `minSeverity` and the
  below-threshold `notes` line.
- `openspec/changes/0040_03_full-apply-review-agent-severity/specs/review-severity/spec.md` — added — two
  requirements covering the agent's threshold behavior and its reporting contract.

**Classes / components** — None.

**Methods / functions** — None. (`REVIEW_SCHEMA` is a module-level constant, not a function; no function
in `workflows/ptp-full-apply.js` is added, removed, or resignatured.)

**Models / data**
- The review agent's returned JSON object — modified — gains `minSeverity` (optional string, lowercase
  canonical `low|medium|high|critical`; absent reads as `low`), alongside the unchanged `terminalState`,
  `superpowersFixes`, `codexFixes`, `openFindings`, and `notes`.
- `review.minSeverity` config key — consumed, not defined here (defined by 0040_01).
