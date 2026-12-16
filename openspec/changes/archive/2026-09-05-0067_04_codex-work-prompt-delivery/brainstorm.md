## Decision

In each `ptp-run-at-model` caller that wraps Skill-tool / slash-command work, add one short
**Codex work-prompt delivery** note stating which PTP-owned files reach the `main=codex` main run
and by which `ptp-skill-contract` § *Agent neutrality* mode (verbatim inline carriage, or a verified
plugin-root path read), including the transitive closure (each `SKILL.md` plus every PTP-owned file
it references for a rule it does not restate, `ptp-skill-contract` included) — and, for `plan`, the
`/ptp:effort` rubric (`commands/effort.md`) plan step 5 applies. The note **references**
`ptp-run-at-model`'s *The `main=codex` direction* self-contained-`$WORK_PROMPT` requirement and
`ptp-skill-contract` § *Agent neutrality*; it restates neither. Documentation-only: no mechanism,
spawn, or config-resolution change, and `main=claude` stays byte-identical. Verified against
`skills/ptp-run-at-model/SKILL.md` (line ~565 self-contained rule) and
`skills/ptp-skill-contract/SKILL.md` (two delivery modes + transitive closure).

## Alternatives

- Restate the two delivery modes in each caller — rejected: duplicates `ptp-skill-contract`, which
  is that contract's single owner (`skill-contract` capability); reference it instead.
- Add nothing and lean on `ptp-run-at-model`'s generic self-contained rule — rejected: that rule is
  generic, so each caller's *specific* closure stays unstated and a Codex main run must infer which
  PTP-owned files it needs. Epic 0067's goal is making `roles.main=codex` work end to end, which
  needs each caller to name its own closure.
- Centralize the note in `ptp-run-at-model` alone — rejected: the closure is caller-specific
  (`plan` → `ptp-brainstorming` + `ptp-writing-plans` + the effort rubric; `apply` →
  `ptp-test-driven-development` + `ptp-verification-before-completion`; `brainstorm` →
  `ptp-brainstorming` only), so it can only be stated per caller.

## Assumptions

- `commands/prd.md` and `commands/analyze.md` are thin front doors carrying no `ptp-run-at-model`
  reference (verified: `grep -c ptp-run-at-model` = 0 for each); the dispatch lives in
  `skills/ptp-prd/SKILL.md` and `skills/ptp-analyze/SKILL.md`, so the delivery note is added there,
  not in the command files.
- `commands/effort.md` is not itself a wrapping `ptp-run-at-model` main-run caller — its apply
  rubric is applied inline within `/ptp:plan` step 5, and its fix mode already documents the
  `roles.main=codex` branch — so its rubric is named as a *delivered file* inside `plan.md`'s note
  rather than carrying a delivery note of its own.
- `ptp-skill-contract` § *Agent neutrality*'s two modes and transitive-closure rule govern any
  PTP-owned skill text delivered to a Codex role, not only the seven replacement skills; the owning
  skills (`ptp-prd`, `ptp-analyze`, `ptp-brainstorm-full`, `ptp-prd-full`) reference that section
  for their own protocol delivery.
- No version bump in this slice; epic 0067's version bump is slice `0067_06_stale-text-and-version-bump`
  (matching the epic-0064 pattern where `0064_05_version-bump` bumped once for the epic).
