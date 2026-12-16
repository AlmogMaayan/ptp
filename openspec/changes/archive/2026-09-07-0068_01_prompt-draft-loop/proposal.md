# Add /ptp:prompt and /ptp:prompt-fix

## Why

A user who wants to describe a change before running `/ptp:brainstorm` (which autonomously plans and
persists a decision to a change folder) has no lightweight way to check that ptp understood their
request first. `/ptp:prompt` gives a direct, conversational "here's what I understood" restatement,
and `/ptp:prompt-fix` lets the user correct it, before anything is committed to disk.

## Build state

GREEN

## What Changes

- Add `commands/prompt.md` — takes free text, restates the assistant's understanding of the request
  back to the user in the main session (no subagent dispatch, no `ptp-run-at-model`, no file written).
- Add `commands/prompt-fix.md` — takes a correction/clarification, updates the held understanding
  from the same conversation, and restates it again.
- Add `skills/ptp-prompt-draft/SKILL.md`, the owning skill of **both** commands (they share one
  understanding-loop contract), following the "one skill owns two commands" pattern `ptp-full`
  already uses for `/ptp:full` + `/ptp:full-plan`.
- **State lives in conversation only.** Neither command persists anything — the accumulated
  understanding is held as ordinary conversational context across `/ptp:prompt` → `/ptp:prompt-fix`
  → `/ptp:prompt-fix` → … turns in one session. This mirrors `/ptp:config`'s "ordinary interactive
  command, not part of the autonomous pipeline" posture: no branch guard (nothing tracked is written),
  no `ptp-run-at-model` wrap (the whole point is a direct, low-latency conversational turn, not a
  deterministic-model background run), `AskUserQuestion` permitted if useful for a follow-up
  clarification.
- `skills/ptp/SKILL.md` gains both command rows, alphabetically positioned.
- **Deferred to later slices (not in scope here):** persisting the accumulated understanding to
  `prompt.md` is `/ptp:prompt-write`'s job (epic `0068`, story `02`); teaching `/ptp:full` to consume
  an existing `prompt.md` is story `03`. This slice produces no file on disk other than its own
  planning artifacts.

## Context

Part of splitting the request to add a conversational prompt-drafting flow (/ptp:prompt, /ptp:prompt-fix, /ptp:prompt-write) whose captured prompt.md /ptp:full can consume, into slices `0068_01_prompt-draft-loop`,
`0068_02_prompt-write-command`, `0068_03_full-consumes-prompt-md`. This slice has no dependencies.
