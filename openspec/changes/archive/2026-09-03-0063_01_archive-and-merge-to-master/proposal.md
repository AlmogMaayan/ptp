# Add /ptp:archive-and-merge-to-master

## Why

`/ptp:archive-and-deploy` already chains `/ptp:archive` into a full `/ptp:deploy`. Separately,
`/ptp:merge-to-master` already runs the same `ptp-deploy` pipeline in its `merge-only` mode (commit →
pr → fix → merge → land, skipping the `deploy`/`deploy-fix` phases by design). There is no command
that chains archive into the merge-only variant — a user who wants "archive this, then land it on
master without triggering the deploy workflow" has to run `/ptp:archive` and then `/ptp:merge-to-master`
by hand.

## Build state

GREEN

## What Changes

- Add `commands/archive-and-merge-to-master.md`, taking the same change-selector argument as
  `/ptp:archive` (id, `epic:all`, `epic:XXXX`, `story:NN`, `epic:XXXX story:NN`, or empty for the
  `openspec list` disambiguation).
- Add `skills/ptp-archive-and-merge-to-master/SKILL.md`, the owning skill of that command. It mirrors
  `ptp-archive-and-deploy`'s orchestration contract exactly (Phase A: `/ptp:archive`'s existing flow,
  unweakened, per resolved change in story order; the archive-convergence gate: Phase B runs only if
  every resolved change reached the `completed` archive terminal state) with one change: **Phase B
  invokes the `ptp-deploy` skill with start phase `commit` and mode `merge-only`** — the same
  merge-only dial `/ptp:merge-to-master` already drives — instead of mode `deploy`.
- No changes to `/ptp:archive`, `/ptp:archive-and-deploy`, `/ptp:merge-to-master`, or the `ptp-deploy`
  skill's pipeline itself — this change only adds a new thin orchestrator that reuses their existing,
  unmodified methodology.
