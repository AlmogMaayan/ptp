# 0092_02_epic-allocation-from-remote

## Why

Epic numbers come from a scan of local folders only, and `openspec/` is gitignored.  Two branches, worktrees or clones of one workspace can therefore pick the same number.

This slice turns on the remote claim that `0092_01_epic-allocate-script` builds.

## Context

Part of splitting `0092_00_epic-number-from-remote` (next ptp epic number from the git remote) into slices `0092_01_epic-allocate-script`, `0092_02_epic-allocation-from-remote`. This slice depends on `0092_01_epic-allocate-script`.

## What Changes

- `skills/ptp-change-selector/SKILL.md` §4: all seven producers run `node scripts/ptp-allocate-epic.js --workspace <root>`, whose contract the `epic-allocation` capability owns.  Exit 0 prints `epic_str`; exit 1 or 2 is a STOP.

- §4 keeps the folder scan as "the local scan", which the script folds into its max and falls back to when there is no remote.

- A STOP's stderr is relayed verbatim, before any write.  On exit 0, the script's stderr notice means the no-remote fallback and goes into the producer's report.

- The "two workspaces may allocate the same epic number, and that is intended" sentence is replaced.  With a seeded remote, one workspace's number is unique across its branches, worktrees and clones.  Two workspaces may still share one.

- The claim push is recorded as the one push outside `ptp-deploy`.  It writes an empty-tree commit to a non-branch ref under `refs/ptp/` and moves no branch.  §4 and `skills/ptp-deploy/SKILL.md` say so, and `/ptp:backlog-run`'s never-push lines except it.

- §4 documents the one-time `--seed` run from the clone that holds the workspace's `openspec/` history.

- Release 0.26.0: plugin and marketplace versions and a README changelog row.

## Capabilities

### Modified Capabilities

- `change-selector`: allocation claims on the remote, the per-workspace sentence, and the one push outside `ptp-deploy`.
- `plugin-docs`: ADDED the 0.26.0 lockstep bump.

## Impact

- No producer command changes.  They all cite §4.

- In this repo, `origin` is HTTPS and the active `git37` account cannot push.  Fresh allocation here STOPs until a push-capable identity is used.

## Success criteria

- After 0.26.0 is installed, an operator with push access to `origin` runs `scripts/ptp-allocate-epic.js` with `--seed` and the workspace root once, from the clone that holds ptp's `openspec/` history.  Afterwards `git ls-remote origin 'refs/ptp/epics/*'` lists a claim equal to that clone's highest local epic, or a higher one.  The apply agent cannot do this, because it must not push.

## Build state

GREEN
