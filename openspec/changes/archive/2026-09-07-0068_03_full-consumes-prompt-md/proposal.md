# Teach /ptp:full to consume prompt.md

## Why

`/ptp:prompt-write` (epic `0068` story `02`) can leave a `prompt.md` sitting in a change folder with
no `proposal.md`, `brainstorm.md`, or `tasks.md` yet — either a freshly allocated folder, or an
existing one the user chose to attach a prompt to. Today `/ptp:full <that-id>` hands the bare id
straight to `ptp:plan-multiple`, whose beat-1 gather step reads `brainstorm.md` / `proposal.md` /
`design.md` / `tasks.md` / spec deltas if present but has no notion of `prompt.md` — so the captured
understanding is silently ignored and the user is forced to re-explain the request as free text.

## Build state

GREEN

## What Changes

- **Scope: `/ptp:full` only** — edits `skills/ptp-full/SKILL.md` (and, if needed, one sentence in
  `commands/full.md`'s Arguments note). Does **not** touch `/ptp:plan`, `/ptp:brainstorm`,
  `/ptp:plan-multiple`, or `/ptp:analyze` — the user's request named only `/ptp:full {change-id}`,
  so widening this is an explicit non-goal here, left to a follow-up if wanted.
- **New step, inside `ptp-full`'s flow, immediately before Phase A step 1's `plan-multiple`
  invocation:** if the resolved argument names an existing `openspec/changes/<id>/` folder and it
  contains `prompt.md` but **neither** `brainstorm.md` nor `proposal.md` (precedence below),
  materialize `prompt.md`'s content verbatim into `openspec/changes/<id>/brainstorm.md`, prefixed
  with `<!-- materialized from prompt.md by /ptp:full -->`. This is the only write here, and it's
  idempotent: a second run sees `brainstorm.md` already present and skips it. Then invoke
  `plan-multiple` with the **same id** as before (never the extracted text — that would make
  `plan-multiple` allocate a fresh epic per `ptp-change-selector` §4, duplicating the folder).
  `plan-multiple`'s existing beat-1 gather already reads `brainstorm.md`, so it needs no change.
- **Precedence:** an existing `brainstorm.md`/`proposal.md` always wins — it is a superset of what
  `prompt.md` captured, so reading `prompt.md` over it would regress to an earlier, less-refined
  request. `prompt.md` is consulted only when neither richer artifact exists yet. No `prompt.md` →
  unchanged today's behavior.
- `commands/full.md`'s `## Arguments` gains one sentence noting the check lives in `ptp-full` (no
  argument-parsing change).

## Context

Part of splitting the request to add a conversational prompt-drafting flow (/ptp:prompt, /ptp:prompt-fix, /ptp:prompt-write) whose captured prompt.md /ptp:full can consume, into slices
`0068_01_prompt-draft-loop`, `0068_02_prompt-write-command`, `0068_03_full-consumes-prompt-md`. This
slice depends on `0068_02_prompt-write-command`.
