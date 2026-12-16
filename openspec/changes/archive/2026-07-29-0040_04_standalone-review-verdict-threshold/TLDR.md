# TLDR — 0040_04_standalone-review-verdict-threshold

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Teach the eight one-shot ptp reviewers and the two archive gates to compute
their PASS/WARN/FAIL-style verdicts against the configurable `review.minSeverity` threshold instead
of a hardcoded Critical/High cutoff, so a below-threshold finding is still reported but no longer
blocks.

## What changes

- Each standalone reviewer resolves `review.minSeverity` (`low`|`medium`|`high`|`critical`, default
  `low`) once per pass, from the same layered config pattern that resolves `review.maxIterations`.
- Verdict tests are qualified with **actionable** (severity at or above the threshold): `FAIL` = any
  actionable Critical, `WARN` = any actionable High, and likewise for `NEEDS FIXES` /
  `FIX BEFORE COMMIT`.
- Below-threshold findings are still classified, still listed, and explicitly labelled
  reported-but-non-blocking.
- Every report names the resolved threshold, and says so beside the verdict when the threshold
  demoted a finding out of the blocking set.
- The `/ptp:archive` and `/ptp:archive-and-deploy` review-clean gates consult the threshold too, so
  the archive gate agrees with what the review loops actually fix. Tasks-complete and
  `openspec validate --strict` stay absolute.
- The four Codex one-shots have the caller resolve the threshold and inline it into the closed-book
  prompt; Codex is never asked to read config.
- The umbrella `skills/ptp/SKILL.md` gets one-line reference edits so its mirrored archive hard rule
  and verdict summary rows don't contradict the ten edited surfaces.
- No behavior change at the default: at `low`, every rule reduces to today's.

## Surface area

**Files**
- `commands/review.md` — modified — step 6's outcome branches become threshold-aware.
- `commands/review-plan.md` — modified — step 5's PASS/WARN/FAIL and step 6's report.
- `skills/ptp-review-brainstorm/SKILL.md` — modified — the *Verdict* section.
- `skills/ptp-review-prd/SKILL.md` — modified — the *Verdict* section.
- `commands/codex-review.md` — modified — inlined threshold; `READY TO ARCHIVE` / `NEEDS FIXES`.
- `commands/codex-review-plan.md` — modified — inlined threshold; `VERDICT:` line.
- `commands/codex-review-prd.md` — modified — inlined threshold; `VERDICT:` line.
- `commands/codex-review-uncommitted.md` — modified — `SAFE TO COMMIT` / `FIX BEFORE COMMIT`.
- `commands/archive.md` — modified — step 4 review-clean confirmation + matching hard rule.
- `skills/ptp-archive-and-deploy/SKILL.md` — modified — Phase A step 1 + hard rules.
- `skills/ptp/SKILL.md` — modified — one-line reference edits only: the mirrored archive hard rule
  and the two flow-table verdict rows, so the umbrella skill cannot contradict the edited gate.
- `openspec/changes/0040_04_standalone-review-verdict-threshold/specs/review-severity/spec.md` — added — new capability.
- `openspec/changes/0040_04_standalone-review-verdict-threshold/specs/archive-and-deploy/spec.md` — added — one added requirement.

**Classes / components**
None.

**Methods / functions**
None.

**Models / data**
None — `review.minSeverity` itself is defined by `0040_01_review-min-severity-config`; this slice
only reads it.
