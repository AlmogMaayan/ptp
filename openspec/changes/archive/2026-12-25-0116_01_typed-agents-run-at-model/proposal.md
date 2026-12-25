# 0116_01_typed-agents-run-at-model

## Why

Every main run of `ptp-run-at-model` starts as `general-purpose`, which loads every tool and starts at a median of 48.2k tokens.  The typed `ptp-apply` and `ptp-review` agents start at about 26k.

## What Changes

- Step 5 of `ptp-run-at-model` gets one table that maps the work of a run to an agent type.

- Four new agent types ship, each with a short tool list: `ptp-work-run` (the default), `ptp-review-run`, `ptp-archive-run` and `ptp-restate-run`.

- Only `/ptp:analyze` keeps `general-purpose`, because it may need the user's own browser, web or MCP tools.

- A run whose type has no `Skill` tool gets the path of the file to read instead of a skill to invoke.

- A run that needs a tool it does not have returns `refused` and names the tool and the step.

- `scripts/check-agent-types.js` checks the table, the agent files behind it, and that every agent file has a tool list.

- The version goes to 0.62.0, with a README changelog row.

Not changed: every command and other skill, both workflows, the vendored archive skill, and `main=codex` runs.

## Capabilities

### Modified Capabilities

- `run-at-model`: how the agent type is chosen, what the new types hold, and what the agent-type check covers.

## Impact

- New files: `agents/ptp-work-run.md`, `agents/ptp-review-run.md`, `agents/ptp-archive-run.md`, `agents/ptp-restate-run.md`.

- Edited: `skills/ptp-run-at-model/SKILL.md`, `scripts/check-agent-types.js`, `scripts/check-prompt-budgets.js`, `scripts/ptp-apply-role-tests.js`, both version files and `README.md`.

- Runs other than `/ptp:analyze` lose web, browser, other MCP, `Monitor` and `PowerShell` tools.  About 25 of 1996 such runs in 30 days used a web or MCP tool, and 163 used `PowerShell`, which `Bash` replaces.

## Success criteria

After the release, first-turn context per agent type is measured from session transcripts and compared with the 48.2k median.  The target is 26k or less.  It is a target, not a gate, so no task checks it.

## Build state

GREEN
