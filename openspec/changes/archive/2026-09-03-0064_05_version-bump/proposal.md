# Bump the ptp plugin version from 0.6.2 to 0.7.0 and record epic 0064

## Why

Epic 0064 adds the `tdd` config key and makes ptp's TDD discipline enforceable across apply,
review, and planning. This final slice ships that work: it bumps the plugin's minor version and
records the release in the README version history. `0.7.0` (minor) is correct — the epic is
additive: a new configurable key plus behavior gated on it under `mandatory`. The enforcement gates
activate only under `mandatory`, and the `advisory` default breaks nothing a consumer depends on
(the advisory-visible changes below are additive, not breaking). The
bump lands in lockstep in both manifests because `/ptp:version` and `/ptp:update` resolve the
installed version from `plugin.json` and the latest from `marketplace.json`, and any drift produces
a false verdict.

## What Changes

- `.claude-plugin/plugin.json` — `.version` becomes `"0.7.0"`. No other key changes.
- `.claude-plugin/marketplace.json` — `.plugins[0].version` becomes `"0.7.0"`, the same string. No
  other key changes.
- `README.md` — one new top row in the `## Changelog` table for `**0.7.0**`, in the existing
  `| **version** | prose |` shape, naming the new `tdd` key (`advisory | mandatory`, default
  `advisory`) and summarizing all seven of the epic's changes across slices `0064_02`–`0064_04`,
  each tagged with its owning slice. The historical rows below it are unchanged.
- `openspec/specs/plugin-docs/spec.md` — one minimal `## ADDED` requirement recording the lockstep
  bump + single README version-history entry, matching the per-bump pattern `0057_12` established.
- No command, skill, agent, workflow, or script behavior changes; only packaging metadata and docs.
  The `tdd` §Configuration table row belongs to `0064_01` and is out of scope here.

## Build state

GREEN

## Context

The changelog row is the epic's single release note; the summary is drawn verbatim from the four
prior slices' proposals and claims only what they state. The four prior slices are planned but not
yet applied, so their own README/config edits are not on disk — this slice edits only the changelog
row and does not duplicate `0064_01`'s §Configuration table work.

Part of splitting `Strengthen ptp's TDD discipline and add a tdd config key that makes it
enforceable` into slices `0064_01_tdd-config-key`, `0064_02_apply-tdd-gate-and-test-entry`,
`0064_03_review-tdd-enforcement`, `0064_04_planner-testability-and-effort`, `0064_05_version-bump`.
This slice depends on all four prior slices and ships last.
