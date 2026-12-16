## Why

Today a user who has shaped a request with `/ptp:prompt` must run `/ptp:prompt-write` and then type `/ptp:full <id>` by hand.

One command should write the prompt and go straight on to the full flow, with no stop in between.

## What Changes

- New `/ptp:prompt-write-and-full [change-id | selector] [model:…] [parallel:…] [fast:…] [scout:…] [--workspace <path>]`, owned by a new `ptp-prompt-write-and-full` skill.
- It runs the `/ptp:prompt-write` flow unchanged, then the `/ptp:full` flow on the id that flow wrote, asking nothing in between.
- It refuses before any write when the target, or its epic container, already holds `brainstorm.md` or `proposal.md`, because `/ptp:full` would then skip brainstorming the new `prompt.md`.
- `parallel:`, `fast:` and `scout:` go to the full half; `model:` goes to the prompt-write half; `--workspace` resolves once for both.
- A `codex.mode` of `required` with no `codex` CLI refuses before any write.
- `/ptp:prompt-write` keeps its rule that it never starts a downstream command; `ptp-full` is unchanged.
- The router, the branch-guard skill and the README list the command; the plugin version becomes 0.41.0.

## Capabilities

### New Capabilities

- `prompt-write-and-full`: the combined write-then-full command, its up-front refusals, its token split, its handoff gate and its report.

## Impact

- New: `commands/prompt-write-and-full.md`, `skills/ptp-prompt-write-and-full/SKILL.md`.
- Edited: `skills/ptp/SKILL.md`, `skills/ptp-branch-guard/SKILL.md`, `README.md`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`.
- Not edited: `skills/ptp-prompt-write/SKILL.md`, `skills/ptp-full/SKILL.md`, `commands/prompt-write.md`, `commands/full.md`.

## Build state

GREEN
