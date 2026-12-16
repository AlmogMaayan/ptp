# 0095_01_draft-to-ready-sonnet-default

## Why

`/ptp:backlog-draft-to-ready` runs at `opus.high` because the default was copied from the backlog commands that compose entries.  Its work is one status equality and one `ready` write per entry, so it meets the mechanical test for the cheapest sufficient model.

## Context

This story is planned from the epic container `0095_00_draft-to-ready-sonnet-default`, whose `brainstorm.md` holds the decision.

## What Changes

- `commands/backlog-draft-to-ready.md` defaults its main run to `sonnet.medium`; the `model:` override token is unchanged.

- `skills/ptp-backlog/SKILL.md` names the target for all four backlog commands: `opus.high` for add, add-multiple and edit, `sonnet.medium` for draft-to-ready.

- The spawn-site audit in `skills/ptp-run-at-model/SKILL.md` gains a backlog-family row with a verdict per command, and its "Result: nil" line names the one downgrade.

- Release 0.27.2: plugin and marketplace versions and a README changelog row.

## Capabilities

### Modified Capabilities

- `backlog`: the draft-to-ready requirement defaults its main run to `sonnet.medium` and gains a scenario pinning it.

## Impact

- `/ptp:backlog-add`, `/ptp:backlog-add-multiple` and `/ptp:backlog-edit` keep `opus.high`, and their requirements are unchanged.

## Build state

GREEN
