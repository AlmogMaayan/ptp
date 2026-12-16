# Codex-ready work-prompt delivery documentation

## Why

Under `roles.main=codex`, `ptp-run-at-model` runs a command's work as a self-contained `codex exec`
prompt with no Skill tool. Each `ptp-run-at-model` caller today tells its main run to "invoke skill X
via the Skill tool" — correct for `main=claude`, but silent about how X's PTP-owned text reaches a
Codex main run. This slice makes each caller state its own Codex work-prompt delivery, so
`roles.main=codex` runs end to end without inferring their closure.

## What Changes

Add one **Codex work-prompt delivery** note to each `ptp-run-at-model` caller that wraps
Skill-tool / slash-command work, naming the PTP-owned files that reach the `main=codex` main run and
the `ptp-skill-contract` § *Agent neutrality* mode (verbatim inline carriage, or a verified
plugin-root path read) plus the transitive closure — **referencing**, never restating,
`ptp-run-at-model`'s *The `main=codex` direction* and `ptp-skill-contract` § *Agent neutrality*:

- **`commands/plan.md`** — `ptp-brainstorming` + `ptp-writing-plans`, plus the `/ptp:effort` rubric
  (`commands/effort.md`) plan step 5 applies, each with its closure.
- **`commands/plan-multiple.md`** — beat 2 delivers `ptp-brainstorming`; each beat-3 member runs
  `/ptp:plan`'s steps 2–6, carrying `plan.md`'s closure.
- **`commands/brainstorm.md`**, **`commands/brainstorm-only.md`** — `ptp-brainstorming`.
- **`commands/apply.md`** — `ptp-test-driven-development` + `ptp-verification-before-completion`.
- **`skills/ptp-prd/SKILL.md`** — its own protocol + `ptp-change-selector` (the external
  `prd:generate` is not PTP-owned).
- **`skills/ptp-analyze/SKILL.md`** — `ptp-systematic-debugging` (bug route) + its own protocol +
  `ptp-change-selector`.
- **`skills/ptp-brainstorm-full/SKILL.md`**, **`skills/ptp-prd-full/SKILL.md`** — Phase A / Phase B
  each carry the delivered skill and its closure.

**Spec delta:** `run-at-model` gains one ADDED requirement that every caller wrapping Skill-tool /
slash-command work document, at the caller, the PTP-owned files delivered to the Codex main run and
the delivery mode plus closure — owning the modes nowhere, deriving no rule.

`commands/prd.md` and `commands/analyze.md` are thin front doors (no `ptp-run-at-model` reference);
their notes live in the owning skills. `commands/effort.md` is not a wrapping caller; its rubric is a
delivered file named in `plan.md`'s note.

## Build state

GREEN

## Context

Part of splitting "Make roles.main=codex work end to end" into slices
`0067_01_apply-stage-codex-role`, `0067_02_review-loop-phase-naming`,
`0067_03_review-fix-dispatch-codex`, `0067_04_codex-work-prompt-delivery`,
`0067_05_single-pass-role-resolution`, `0067_06_stale-text-and-version-bump`. This slice has no
dependencies. Documentation-only: no mechanism change, `main=claude` byte-identical. The version bump
for epic 0067 is slice `0067_06`.
