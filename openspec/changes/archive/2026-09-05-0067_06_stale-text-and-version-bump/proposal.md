# Bump the ptp plugin from 0.7.2 to 0.8.0, record epic 0067, and clear its stale text

## Why

Epic 0067 makes `roles.main=codex` work end to end across the apply stage, the review loop, and the
single-pass review commands. This final slice ships it: bump the minor version, record the release
in the README changelog, and remove text the epic's own consumers made false. `0.8.0` (minor) is
correct — the epic is additive and backward-compatible: at the default `roles.main=claude` every
flow stays byte-identical per each prior slice's proposal.

## What Changes

- `.claude-plugin/plugin.json` — `.version` becomes `"0.8.0"`. No other key changes.
- `.claude-plugin/marketplace.json` — `.plugins[0].version` becomes `"0.8.0"`, the same string. No
  other key changes.
- `README.md` — one new top row in the `## Changelog` table for `**0.8.0**`, in the existing
  `| **version** | prose |` shape, summarizing epic 0067 across all five prior slices — apply-stage
  role-awareness (0067_01), the review-loop phase-dispatch naming fix (0067_02), role-aware fix
  dispatch (0067_03), Codex work-prompt delivery documentation (0067_04), single-pass command role
  resolution (0067_05) — each clause tagged with its slice. Historical rows are unchanged.
- `README.md` — the `/ptp:review-full` and `/ptp:review-plan-full` rows are re-worded from "the main
  agent to convergence, then Codex to convergence" to the role-generalized framing 0067_02/0067_03
  established: the resolved reviewer, not always Codex, runs the second phase.
- `skills/ptp-agent-roles/SKILL.md` — four now-false "no consumer yet" claims are removed (the
  Purpose paragraph, the Default-preservation sentence, a Harness-framing clause, and a Summary
  bullet clause), each now false since 0067_01/03/05 wired real consumers. The sentence before each
  clause stays; the removal is text-only.
- `openspec/specs/plugin-docs/spec.md` — one minimal `## ADDED` requirement recording the lockstep
  bump + single README changelog entry, per the `0057_12`/`0064_05` pattern.
- No command, skill, agent, workflow, or script behavior changes beyond the four stale-text removals.
  Packaging + docs + cleanup only.

## Build state

GREEN

## Context

The changelog row is the epic's single release note; its summary is drawn verbatim from the five
prior slices' proposals. Those slices are planned but not yet applied, so the four stale-text removals
here are made against the live pre-epic text of `skills/ptp-agent-roles/SKILL.md`.

Part of splitting 'Make roles.main=codex work end to end' into slices `0067_01_apply-stage-codex-role`,
`0067_02_review-loop-phase-naming`, `0067_03_review-fix-dispatch-codex`,
`0067_04_codex-work-prompt-delivery`, `0067_05_single-pass-role-resolution`,
`0067_06_stale-text-and-version-bump`. This slice depends on all five prior slices and ships last.
