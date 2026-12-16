# 0098_01_backlog-continue-and-deploy

## Why

After `/ptp:backlog-continue` archives a finished epic, the user still has to run `/ptp:deploy` by hand.  A new command does both in one step and ships only when the archive succeeded.

## What Changes

- New front door `commands/backlog-continue-and-deploy.md`, laid out like `commands/archive-and-deploy.md`, with `disable-model-invocation: true`.

- New owner skill `skills/ptp-backlog-continue-and-deploy/SKILL.md`, modelled on `skills/ptp-archive-and-deploy/SKILL.md`.  It refuses on `master`/`main` and on an unauthenticated `gh`.  Phase A runs the `ptp-backlog-continue` flow unchanged.  A gate admits the deploy only when the bare flow settled every prefix.  Phase B runs `ptp-deploy` once at `sonnet.medium`, start phase `commit`, mode `deploy`.

- `skills/ptp-backlog-continue/SKILL.md` is not edited.

- Registration: a router row in `skills/ptp/SKILL.md`, the skill in the `sonnet.medium` site list of `skills/ptp-run-at-model/SKILL.md`, and a category paragraph in `skills/ptp-branch-guard/SKILL.md`.

- README rows (Epic backlog table, quick-reference card, Skills list), version `0.31.0` in both manifests, and a changelog row.

## Capabilities

### Modified Capabilities

- `backlog-continue`: three new requirements for `/ptp:backlog-continue-and-deploy` — the unchanged continue phase, the deploy gate, and the single relayed deploy.

- `plugin-docs`: the README documents the new command, and the `0.31.0` bump.

## Impact

- The issue-text flow and `phase:apply` behave as they do today and never deploy.

- `scripts/check-prompt-budgets.js` must report no new violation.  Its 8 existing violations stay out of scope.

## Build state

GREEN
