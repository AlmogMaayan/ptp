# 0092_01_epic-allocate-script

## Why

Epic numbers come from a scan of local folders only, so two branches, worktrees or clones can pick the same number.  This slice builds and tests the tool that reserves the next number on the git remote, before any producer depends on it.

## Context

Part of splitting `0092_00_epic-number-from-remote` (next ptp epic number from the git remote) into slices `0092_01_epic-allocate-script`, `0092_02_epic-allocation-from-remote`. This slice depends on nothing; `0092_02_epic-allocation-from-remote` depends on it.

## What Changes

- New `scripts/ptp-allocate-epic.js --workspace <root> [--seed]`.  It reads the highest `refs/ptp/[<slug>/]epics/NNNN` claim on the remote, takes the max with the local §4 scan, and reserves `max + 1` with an empty-tree commit pushed under an absent-ref lease.  It prints the 4-digit number.

- Only a porcelain `*` result wins.  A lost race retries, five attempts in total.  Any other rejection STOPs.

- Every git call is non-interactive.  Every remote STOP names the URL, and an unreachable one also suggests an SSH host alias.

- The remote is `origin`, else the only remote.  Several remotes without `origin` STOP, and no remote falls back to the local scan.

- `--seed` claims the local max itself when it is above the remote's highest claim.

- `deriveSlug` joins the exports of `scripts/ptp-resolve-workspace.js`.

- A `--self-test` over temp bare repos joins `scripts/ptp-test.js` as `allocate-epic-self-test`, and the README suite paragraph names it.

## Capabilities

### New Capabilities

- `epic-allocation`: the allocation script's read, claim, retry, remote, seed and test contract.

## Impact

- No producer calls the script yet.  `skills/ptp-change-selector/SKILL.md` §4, the `change-selector` spec and the never-push prose are unchanged here and belong to `0092_02_epic-allocation-from-remote`.

- The plugin version and the README changelog row also belong to `0092_02`.

## Build state

GREEN
