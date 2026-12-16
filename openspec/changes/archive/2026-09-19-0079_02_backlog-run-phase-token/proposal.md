# 0079_02_backlog-run-phase-token

## Why

`/ptp:backlog-run` can only run an epic end to end (`/ptp:full`, landing `in-review`). The
split-lifecycle epic (`ready` → plan → `planned` → apply → `in-review` → `done`) needs a way to run
ready epics through **planning only**. Slice `0079_01` added the `planned` status and its
`in-progress → planned` transition row but named no performer; this slice makes `/ptp:backlog-run`
that performer via a per-invocation `phase:{phase}` token.

## What Changes

- **A new `phase:{plan,full}` token** joins `/ptp:backlog-run`, reusing `ptp-run-at-model`'s
  `fast:`/`count:`/`ticket:` detect-then-validate / lowercase-prefix / at-most-one-candidate /
  strip-before-use grammar **by reference**. Enum body `{plan, full}`; an out-of-enum body refuses
  like `count:0`; the token joins the residual-argument allowlist and is **freely combinable** with
  both `count:` and `ticket:` (no mutual exclusion — which flow runs is orthogonal to how many/which
  epics run).
- **`phase:plan`** drives the `/ptp:full-plan` flow (Phase A only, owned by `ptp-full`) inline in
  place of `/ptp:full`, gates on plan-and-dual-review convergence instead of apply-convergence, and on
  convergence writes `in-progress → planned` (slice `0079_01`'s row) in place of
  `in-progress → in-review`. A non-converged plan halts the run and writes `in-progress → blocked`,
  unchanged in mechanism.
- **`phase:full`** is the explicit synonym for today's default (`/ptp:full`, converged epics land
  `in-review`); an absent token resolves to `phase:full`, so the default path is byte-identical.
- **The terminal report is reworked** so the nested "stopped at plan convergence" shape — today a
  **halt** under `phase:full` — reads as the **success** case under `phase:plan`: a `processed` epic
  reports entry status `planned` ("deliberately stopped at plan"), distinguished from a
  "failed to converge → `blocked`" epic, and the report names the phase in effect.

Excludes `/ptp:backlog-continue` (sibling slice `0079_03`). The one permitted nesting level is
unchanged — the runner stays unwrapped at level 0 and Phase A's own subagents are that level.

## Build state

RED — `phase:plan` lands epics on `planned`, which has no forward settle command until 0079_03_backlog-continue-phase-apply

## Impact

- **Skills:** `skills/ptp-backlog-run/SKILL.md`. **Commands:** `commands/backlog-run.md`.
- **Specs:** `backlog-run`.
- **Docs/manifests:** `README.md`; `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json` version bump.
- **Depends on** `0079_01_backlog-planned-status` (the `planned` status, its `in-progress → planned`
  row, and the `notes` vocabulary this slice writes).

## Context

Part of splitting `0079_01_backlog-run-phase-plan-token` (add a per-invocation `phase:{phase}` token to `/ptp:backlog-run` and a matching `phase:apply` mode to `/ptp:backlog-continue`) into slices `0079_01_backlog-planned-status`, `0079_02_backlog-run-phase-token`, `0079_03_backlog-continue-phase-apply`. This slice depends on `0079_01_backlog-planned-status`.
