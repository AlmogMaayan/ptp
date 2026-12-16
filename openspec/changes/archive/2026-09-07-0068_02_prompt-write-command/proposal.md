# Add /ptp:prompt-write

## Why

`/ptp:prompt` and `/ptp:prompt-fix` (epic `0068` story `01`) hold an accumulated understanding of a
request purely in conversation, writing nothing to disk. There is no way to hand that understanding
to the rest of the ptp flow until it is persisted. `/ptp:prompt-write` closes that gap: it takes the
conversation's accumulated understanding and writes it to a durable `prompt.md`, either into an
existing change folder or into a freshly allocated one.

## Build state

GREEN

## What Changes

- Add `commands/prompt-write.md` — thin front door, `argument-hint` of an optional change-id
  (resolved via `ptp-change-selector`) or nothing.
- Add `skills/ptp-prompt-write/SKILL.md` — the owning skill.
- **Argument grammar (hybrid producer/consumer, per `ptp-change-selector` §5):**
  - **An existing change-id is given** (resolved through `ptp-change-selector`'s selector grammar —
    bare id, or `epic:XXXX story:NN`) and it resolves to exactly one active change → write
    `openspec/changes/<change-id>/prompt.md` into that folder. A selector resolving to more than one
    change is not addressable here (this command writes one file into one folder) — STOP and ask for
    a bare id or `epic:XXXX story:NN`, the same posture `ptp-change-selector` §5 documents for
    `/ptp:codex-review-uncommitted`.
  - **No change-id given, or a value that resolves to no existing change** → allocate a fresh
    `XXXX_01_<desc>` per `ptp-change-selector` §4 (epic allocation), `<desc>` derived from the
    accumulated understanding's subject (≤ 5 kebab-case words), create
    `openspec/changes/<XXXX_01_desc>/`, and write `prompt.md` there.
- **`prompt.md` shape** — a durable transcript of the accumulated understanding, not a structured
  data file (nothing downstream parses fields out of it beyond reading it as free text):
  ```markdown
  # Prompt

  ## Understanding

  <the current, final restated understanding from the /ptp:prompt / /ptp:prompt-fix conversation>

  ## Assumptions

  <bullet list of assumptions made along the way, if any — omit the section if none>

  ## Source

  Captured via /ptp:prompt-write from a /ptp:prompt / /ptp:prompt-fix conversation on <date>.
  ```
- This command **only** writes `prompt.md` and reports the change id plus the next-command
  suggestion (`/ptp:full <change-id>`, or `/ptp:plan <change-id>`). It does **not** auto-invoke
  `/ptp:plan`, `/ptp:brainstorm`, `/ptp:plan-multiple`, or `/ptp:full` — those remain explicit
  user actions.
- **Branch safety** — this command creates/updates a tracked file under `openspec/changes/`, so it
  is a **write-capable** step per `ptp-branch-guard` and runs that preamble exactly like
  `/ptp:brainstorm`/`/ptp:plan`: no-op on a feature branch, cuts one on `master`/`main` (leaf: the
  resolved or newly allocated change id).
- If invoked with no prior `/ptp:prompt` conversation in context (nothing accumulated to write),
  STOP and say so rather than writing an empty or fabricated `prompt.md`.
- `skills/ptp/SKILL.md` gains the new command row, alphabetically positioned.

## Context

Part of splitting the request to add a conversational prompt-drafting flow (/ptp:prompt, /ptp:prompt-fix, /ptp:prompt-write) whose captured prompt.md /ptp:full can consume, into slices
`0068_01_prompt-draft-loop`, `0068_02_prompt-write-command`, `0068_03_full-consumes-prompt-md`. This
slice depends on `0068_01_prompt-draft-loop`.
