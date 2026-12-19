## Why

OpenSpec 1.14.1 and newer warn when a requirement description is over 500 characters, and `--strict` turns that warning into a failure.

All 5 of ptp's latest changes fail `openspec validate --strict` on OpenSpec 2.4.1 for that reason alone, and ptp treats a failed strict validation as a hard stop.

## What Changes

- `skills/ptp-artifact-contract/SKILL.md` §2 gets one new shape rule.  An `ADDED` requirement description, the lines below its heading, holds at most 500 characters, not counting blank lines and fenced code.  Extra detail goes into scenarios or a separate requirement.  A `MODIFIED` description over the limit is never longer than the one it replaces.
- `schemas/ptp-compact/schema.yaml`, its identical copy `openspec/schemas/ptp-compact/schema.yaml`, and the spec-delta bullet of `commands/plan.md` step 3 each get a short pointer to that rule, never a restatement.
- No linter check is added.  `openspec validate <change-id> --strict` stays the only enforcement.
- A sentence under the README Prerequisites table notes that OpenSpec 1.14.1 or newer enforces the rule for `ADDED` requirements and 2.1.1 or newer for `MODIFIED` growth, and that OpenSpec 2.4.1 needs Node 22.20.0 or newer.
- Version 0.50.0 becomes 0.51.0, with one README changelog row.

## Capabilities

### Modified Capabilities

- `compact-artifact-contract`: the contract states the requirement-description length rule.

## Impact

- Requirements already in `openspec/specs/` are not rewritten.
- `prompt-budgets` already fails on two backlog commands, so `scripts/ptp-test.js` still reports that one step red.

## Build state

GREEN
