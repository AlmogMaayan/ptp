# 0087_01_run-at-model-agent-type-not-found

## Why

`ptp-run-at-model` step 5 tells the caller to spawn an Agent-tool subagent but never names its `subagent_type`.  Callers fill the open slot with the skill's own name, `ptp:ptp-run-at-model`, and the harness rejects the spawn before any work runs.

## Context

This story is the first and only story of the epic container `0087_00_run-at-model-agent-type-not-found`.  It is planned from that container's `brainstorm.md` (the decision) and `analysis.md` (the evidence), both read in place.

## What Changes

- `skills/ptp-run-at-model/SKILL.md` step 5 (`main == claude`) pins the spawn to the `general-purpose` agent type.  It adds a prose-only rule that a skill name is never a valid agent type.  The `main == codex` branch is unchanged.

- Nine prose sites stop calling the spawn "a `ptp-run-at-model` subagent".  They are in `skills/ptp-deploy/SKILL.md` (5 sites), `skills/ptp-backlog-run/SKILL.md` (3) and `skills/ptp-backlog-continue/SKILL.md` (1).  The new wording is "the `ptp-run-at-model` main run" or "the subagent `ptp-run-at-model` spawns".

- A new zero-dependency check, `scripts/check-agent-types.js` (with `--self-test`), runs as the `agent-types` step of `scripts/ptp-test.js`.  It fails when step 5 names no `general-purpose` agent type.  It also fails when any `subagent_type` / `agentType` value under `skills/`, `commands/`, `workflows/` or `agents/` is neither a listed harness built-in nor `ptp:<name>` with an existing `agents/<name>.md`.

- Release 0.22.1: both manifests move from `0.22.0`, and the README gains one changelog row and a note on the suite's new check.

## Capabilities

- `run-at-model` — MODIFIED *Run work in a single foreground subagent via the Agent tool* to pin the agent type and forbid calling the skill an agent.  ADDED the agent-type regression check.

- `plugin-docs` — ADDED the 0.22.1 lockstep bump.

## Impact

- No runtime behavior changes.  Every caller of `ptp-run-at-model` stops being exposed to the spawn failure.

- A future spawn site that names an unknown agent type fails `node scripts/ptp-test.js`.  A new harness built-in means editing the check's allowlist.

## Build state

GREEN
