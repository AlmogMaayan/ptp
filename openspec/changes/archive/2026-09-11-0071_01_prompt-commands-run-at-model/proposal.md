# Wire the /ptp:prompt command family through ptp-run-at-model + the model: token

## Why

`/ptp:prompt`, `/ptp:prompt-fix`, and `/ptp:prompt-write` are the last commands that still run their
real work inline at whatever model the session happens to be on, and none accepts the
`model:<model>.<effort>` override token every other `opus.high` caller already supports. This slice
wraps all three through `ptp-run-at-model` at an `opus.high` default and opts them into the
already-single-sourced token.

## What Changes

- **`skills/ptp-prompt-draft/SKILL.md`** gains a `## Run at model` dispatch section that parses-and-
  strips the `model:` token in the outer session and runs `/ptp:prompt` / `/ptp:prompt-fix`'s
  restatement through one foreground `ptp-run-at-model` main run at the resolved target; its "no
  `ptp-run-at-model` wrap / no subagent dispatch" rules are dropped. Because the main run is
  non-interactive, `AskUserQuestion` moves out of the work: the main run lists assumptions and open
  questions in its restatement, and the outer session performs the confirm-or-`/ptp:prompt-fix` ask
  after the relay.
- **`skills/ptp-prompt-write/SKILL.md`** gains the same `## Run at model` dispatch; the `model:`
  parse, the no-understanding / ambiguous-selector STOPs, the selector resolution-or-allocation, and
  the branch guard stay in the outer session (the branch name needs the resolved id), and the main
  run writes `prompt.md`.
- **`commands/prompt.md`, `commands/prompt-fix.md`, `commands/prompt-write.md`** advertise the token
  non-normatively (frontmatter `argument-hint` + one `## Arguments` pointer) and stop stating "No …
  token parsing"; they stay thin front doors.
- **`skills/ptp-run-at-model/SKILL.md`** adds the three commands (and their skills) to the `model:`
  token supporting-callers sentence and to the Spawn-site audit `opus.high` row.
- **Spec deltas:** `run-at-model` gains an ADDED "prompt commands honor the caller-side model:
  override token" requirement; `ptp-prompt-draft` REMOVEs its "ordinary interactive commands / no
  wrap" requirement and ADDs a "run through ptp-run-at-model" one; `ptp-prompt-write` ADDs a "run
  through ptp-run-at-model" requirement.
- **`README.md`** gains a changelog row and the three commands in the `model:` switch's "Accepted by"
  cell; **`.claude-plugin/plugin.json`** and **`.claude-plugin/marketplace.json`** bump to `0.12.0`.

## Build state

GREEN

## Context

Mirrors archived `0065_01_model-effort-override-token`, which wired `/ptp:analyze` this same way;
`skills/ptp-analyze/SKILL.md` is the reference dispatch pattern and `commands/analyze.md` the
reference thin front door. The token grammar stays single-sourced in
`skills/ptp-run-at-model/SKILL.md`.
