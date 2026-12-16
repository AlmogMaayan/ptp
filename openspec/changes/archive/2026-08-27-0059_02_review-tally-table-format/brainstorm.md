# Brainstorm — 0059_02_review-tally-table-format

## Decision

Define the review-cycle tally table **once**, as a new operation-scoped reference
`skills/ptp-review-loop/references/review-tally-table.md`, registered in that skill's existing
`## Section index` (`skills/ptp-review-loop/SKILL.md:41-46`) beside `code-marker-fingerprint.md` and
`code-marker-skip-eligibility.md`. It fixes a caption (`change id` + the run's own verbatim terminal
state), a fixed eight-column table (`Reviewer | Cycles | Found | Accepted | Rejected |
Below threshold | Fixed | Capped`), a totals row, and the three edge renderings (skip row, `unknown`
cell, empty case). The five standalone `-loop` commands become its first consumers by one edit to
their shared printer: the `DONE` and `ITERATION CAP REACHED` report lists in
`skills/ptp-review-loop/SKILL.md:629-706` each gain the tally as their first item. The commands
themselves are untouched — all five are ordinary thin front doors whose bodies `check-prompt-budgets.js`
pins to `## Arguments` / `## Owner` / `## Report` at ≤300 words (`scripts/check-prompt-budgets.js:38,486`),
so no format text may live there.

## Alternatives

- **A new top-level skill `ptp-review-tally-table`** — rejected: a skill is a *routing* surface with a
  frontmatter description budget and a router policy row; this is an operation-scoped section loaded on
  one trigger, which is exactly what `references/` already exists for in this skill.
- **Restate the format in each printer (loop, `-full`, reports, rollup)** — rejected: four normative
  copies is the duplication the compact artifact contract's single-owner rule forbids
  (`skills/ptp-artifact-contract/SKILL.md:8-15`).
- **Render the format inside each `-loop` command file** — rejected: the ordinary-command shape check
  fails on any extra `##` section, and five copies reintroduce the same duplication.
- **Emit machine-readable JSON instead of a table** — rejected: 0059_03 already persists the tally in
  stage markers; this slice's job is the human-readable print.

## Assumptions

- `reviewTally` arrives from sibling 0059_01 with the counts named in that slice's contract; nothing
  here is implemented until 0059_01 lands.
- A standalone `-loop` run configures exactly one reviewer phase, so it renders one reviewer row plus
  totals and never a Codex skip row — an explicit `codex-*-loop` bypasses the mode gate
  (`openspec/specs/codex-mode/spec.md:98`). The skip row is defined here for 0059_04's `-full` printers.
- Under `deferMarker = true` the loop returns the tally instead of printing it; the `-full` print is
  0059_04's, matching how the marker write already defers (`skills/ptp-review-loop/SKILL.md:381-395`).
- No heading in the new reference may read `Terminal states` — the seven-policy single-owner scan
  covers `references/` files (`scripts/check-prompt-budgets.js:483,602-616`).
