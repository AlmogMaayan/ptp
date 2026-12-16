# 0093_02_epic-id-generator-config-docs

## Why

0093_01 makes the epic allocator claim on the git remote only under `epic-id-generator: github`, with `self` the default.  The prose, the config registry and the README still promise a remote claim unconditionally, and no one can set the key through `/ptp:config`.

## Context

Part of splitting `epic-id-generator config key (self|github, default self)` into slices `0093_01_epic-allocate-generator-gate`, `0093_02_epic-id-generator-config-docs`. This slice depends on `0093_01_epic-allocate-generator-gate`.

## What Changes

- `skills/ptp-change-selector/SKILL.md` §4 becomes the validity owner of `epic-id-generator`.  It says the script resolves the key itself, so producers run the same command under either value.

- §4's remote-uniqueness, claim-push and one-time `--seed` sentences apply only under `github`.  Under `self` the number comes from the local scan, and two clones may share one.

- The never-push carve-outs in `skills/ptp-deploy/SKILL.md` and `skills/ptp-backlog-run/SKILL.md` name the claim only under `github`.

- `skills/ptp-workspace/SKILL.md` names `ptp-change-selector` as the key's owner.

- `skills/ptp-config/SKILL.md` gains registry entry 33, a top-level enum like `tdd-plugin`, with its menu item, value subsection, merge-write clause, error row and hard rule.

- `README.md` gains a key row, the conditional backlog-run claim wording, and a 0.27.0 changelog row.  The 0.26.0 row stays untouched.

- Release 0.27.0 bumps `plugin.json` and `marketplace.json`.

## Capabilities

### Modified Capabilities

- `change-selector`: MODIFIED, on top of 0092_02's text, so the remote claim, its push and its seed apply only under `github`.
- `config`: ADDED the `epic-id-generator` key; MODIFIED the `brainstorm.scout` entry, which is no longer last.
- `plugin-docs`: ADDED the README key row and the 0.27.0 bump.

## Impact

- No script, self-test or producer command changes.

- This change archives after 0092_02, because it MODIFIES a requirement that only 0092_02's archive adds to the main spec.

## Build state

GREEN
