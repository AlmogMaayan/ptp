# Wire /ptp:analyze through ptp-run-at-model at opus.high

## Why

`/ptp:analyze` never dispatches a deterministic model run: `commands/analyze.md` invokes the
`ptp-analyze` skill and nothing else, and `skills/ptp-analyze/SKILL.md:10` only *describes* an
`opus.high` target in passive prose, so the investigation and the analysis-doc write execute inline
at whatever model the session happens to be on. The `analyze` capability has required that dispatch
since change `0056_01`, but no runtime surface ever implemented it.

## What Changes

- **`skills/ptp-analyze/SKILL.md`** gains an imperative run-at-model section: the outer session runs
  the `ptp-branch-guard` preamble (branch name from a ≤5-kebab-word summary of the subject) as its
  only outer precondition, then invokes `ptp-run-at-model` once at `opus.high` with the work being
  the rest of the skill — classify, route, investigate, resolve-or-allocate the change folder, write
  `analysis.md`. The prompt carries the raw subject and the no-op branch-guard note; the outer session
  relays `completed` / `refused` / `needs-human-action`. Its passive *Model dispatch target* paragraph
  becomes a pointer to that section.
- **`commands/analyze.md` is not edited.** It is an *ordinary* command owned by `ptp-analyze`
  (`skills/ptp/SKILL.md`), so `prompt-compaction` binds it to exactly `## Arguments`, `## Owner`,
  `## Report`; the wiring belongs in the owning skill, as it does for `/ptp:prd`.
- **`skills/ptp-telemetry/references/15-the-auto-start-preamble.md` §15.6** stops listing
  `/ptp:analyze` among the commands outside the telemetry auto-start funnel, since routing through
  `ptp-run-at-model` closes that gap, and states coverage in terms of a command whose main work
  routes through the skill directly or through its owning skill.
- **Spec deltas.** `analyze`: the existing `opus.high` requirement is modified to pin *where* the
  wiring lives and to keep `commands/analyze.md` within the ordinary-command shape. `telemetry`: the
  auto-start preamble requirement drops `/ptp:analyze` from its coverage-gap enumeration and
  re-points its outside-the-funnel scenario.
- **`skills/ptp-run-at-model/SKILL.md`** gains one name. Its representative *Which commands use this
  skill* table already lists `analyze` and needs no edit, but its *Spawn-site audit* row is taken from
  the site **files** themselves, and after this change the file naming the `opus.high` target is
  `skills/ptp-analyze/SKILL.md` — so that row's `skills/` half must name `ptp-analyze`, exactly as it
  names `ptp-prd` for the identically-shaped `/ptp:prd` dispatch.
