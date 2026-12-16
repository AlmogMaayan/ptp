# 0038_01_backlog-continue-command

## Why

`/ptp:backlog-run` correctly halts an epic when `/ptp:full` doesn't converge — most commonly because
the apply agent leaves manual-only verification tasks unchecked (a GUI walkthrough no tool in the
session can perform) and stops rather than fabricate verification. But once a human actually performs
that manual check, there is no way back to `done`: `ptp-backlog`'s transition table permits only
`blocked → pending` (a full reset) and forbids every writer except the runner itself from ever
setting `done`. Finishing a halted epic today means either re-running the entire `/ptp:full` cycle
from scratch (re-planning and re-applying work that is already implemented) or leaving the backlog
entry `blocked` forever while the user finishes the epic by hand outside the backlog machinery
entirely. Neither is what "I checked it, it's fine" should cost.

## What Changes

- Add `commands/backlog-continue.md` — a thin command taking optional free-text issue notes, that
  locates the single currently-halted backlog entry and either finishes it (bare invocation) or
  re-applies a scoped fix pass against it (issue-text invocation).
- Add `skills/ptp-backlog-continue/SKILL.md` owning this command's methodology: halted-entry
  selection, the bare "finish" flow (checkbox sign-off → re-verify → review-full → archive → status
  transition), the issue-text "fix pass" flow, and the report contract.
- Extend `skills/ptp-backlog/SKILL.md`'s status transition table **additively** with one new row:
  `blocked → done`, performed **only** by `/ptp:backlog-continue`, gated on the entry being `blocked`
  with non-empty `changeEpics`, and only as the direct result of that same invocation's own
  review-full → archive sequence completing successfully — never applied retroactively to an
  already-settled `blocked` entry from a prior session.
- **BREAKING**: none — this is a pure addition. No existing command's behavior, schema field, or
  transition changes.

## Context

`ptp-backlog-run`'s halt gate (`skills/ptp-backlog-run/SKILL.md`) sets a non-converged epic to
`status: blocked` and records the halted change(s) in `changeEpics` with attribution
`terminal-report`. `ptp-backlog`'s transition table (`skills/ptp-backlog/SKILL.md`) then permits
exactly one user-facing transition out of `blocked`: a gated reset to `pending` via
`/ptp:backlog-edit`, which retains the prior `changeEpics` for the next attempt. `done` is reachable
only via `in-progress → done`, written solely by the runner on `/ptp:full` convergence
(`ptp-full-apply`'s review-convergence gate reaching `BOTH_PHASES_DONE`/mode-skip for every story).

This is exactly the situation the user hit: `/ptp:backlog-run` nested `/ptp:full` for `BK-0001`,
which fell back to a single-slice plan (`0185_01_provision-tab-split`), converged planning, then
implemented and verified the XAML tab-split — `dotnet build`/`dotnet test` passing at parity,
`openspec validate --strict` passing, 34/47 `tasks.md` tasks checked — but left the remaining 13
tasks unchecked because they are a live-app manual GUI walkthrough. Per `ptp-apply`'s contract
(`agents/ptp-apply.md`), `stageReached` cannot be `"completed"` unless every task shows `[x]`, so it
correctly returned `"blocked"`, code review never ran, and `ptp-backlog-run` recorded the halt.

## Goals

- Typing `/ptp:backlog-continue` with no arguments after manually completing that walkthrough
  finishes the halted epic end-to-end: sign off the remaining tasks, re-verify, run code review, and
  land the backlog entry on `done` — without re-planning or re-applying already-implemented work.
- Typing `/ptp:backlog-continue {issue text}` when the manual walkthrough surfaced a real problem
  drives a scoped fix pass against the same change, on the same branch, guided by that issue text —
  then leaves the epic halted again, waiting for another manual check.
- The command never guesses which epic it's acting on: it identifies the halted entry from
  `openspec/backlog.json` itself and refuses (naming candidates) if zero or more than one qualify.
- The bare "finish" path never blindly trusts a stale automated failure: it re-validates and
  re-verifies (openspec validate, build, tests) before running review-full, so an unrelated build
  break isn't waved through just because the user typed the confirm command.

## Non-goals

- **Not** a general-purpose backlog editor. Status changes this command can make are limited to the
  one new `blocked → done` row; every other transition still goes through `/ptp:backlog-edit`.
- **Not** a replacement for `/ptp:backlog-edit`'s reconciliation machinery. If the halted entry's
  `changeEpics`/`attributionWarnings` state is itself inconsistent (e.g. a stale `in-progress`
  baseline), that is still `/ptp:backlog-edit`'s job; `/ptp:backlog-continue` only ever acts on an
  entry that is already cleanly `blocked`.
- **Not** resuming further backlog epics after finishing the halted one. Continuing to the rest of the
  ready set is still a separate, explicit `/ptp:backlog-run` invocation.
- **Not** teaching `ptp-apply` a new structured "manual-only" signal. This command's bare/issue-text
  split *is* the signal — supplied by the user's own invocation, not inferred from `ptp-apply`'s
  free-text `notes`.
- **Not** multi-epic. If more than one backlog entry is halted (`blocked` with non-empty
  `changeEpics`) at once, the command refuses rather than picking one.

## Alternatives considered

- **Reset to `pending`, let `/ptp:backlog-run` redo the whole `/ptp:full` cycle.** Rejected: discards
  already-completed plan + apply work and risks a second, divergent implementation pass over files
  the first pass already touched. Higher risk, more tokens, same outcome.
- **Add a `done` disposition to `/ptp:backlog-edit`'s recovery machinery instead of a new command.**
  Rejected: `ptp-backlog`'s "no recovery path may set done" rule exists because a recovery disposition
  reasons about a *stranded, possibly-crashed* run with no durable proof of review convergence.
  `/ptp:backlog-continue`'s bare path is different in kind: it performs review-full and archive
  itself, in the same invocation, and only then transitions — the durable proof is that invocation's
  own successful review-full report, not an assumption about a stranded run. Folding that into
  `/ptp:backlog-edit` would blur "recover a stranded entry" and "finish a completed one" behind one
  command and one gate.
- **Have the halt itself carry a structured "manual-verification-pending" flag** (extending
  `ptp-apply`'s return schema and `ptp-full-apply`'s outcome mapping) so `/ptp:backlog-continue` could
  auto-detect intent instead of relying on bare-vs-issue-text. Deferred: broadening `ptp-apply`'s
  schema and `ptp-full-apply`'s outcome table is a larger, separate surface change with its own
  blast radius across every `/ptp:full` caller. This change gets the same practical benefit — a safe
  resume path — without touching that schema, because the user's own invocation shape is a sufficient
  and simpler signal.

## Design

See `design.md` for the full mechanics (target selection, the bare flow, the issue-text flow, the new
transition row and its guard, and the report contract).

## Risks & edge cases

- **Stale halted entry from an old session.** The target-selection rule reads the live
  `openspec/backlog.json` at invocation time, same as every other backlog command — it has no memory
  of which halt is "current" beyond what the file says, so an old `blocked`+`changeEpics` entry is as
  eligible as a fresh one. This is intentional (the file is the single source of truth) but means a
  user who left one epic blocked and later hits a second halt must resolve or explicitly select
  between them; see `design.md`'s multi-candidate refusal.
- **Manual sign-off with a real automated failure underneath.** Addressed by re-running
  `openspec validate --strict` and the project's build/test suite before review-full on the bare path
  — a stale build break still surfaces as a refusal rather than being silently archived.
- **Issue-text fix pass needing a task not in `tasks.md`.** The fix-pass agent follows `ptp-apply`'s
  own discipline: it does not invent tasks; if a genuinely new task is required it stops and reports
  rather than fabricating one.
- **Concurrent backlog writes.** Same whole-file read-modify-write, no-locking posture as every other
  `ptp-backlog` writer — an edit racing this command's write can be lost, exactly as documented
  elsewhere in the backlog contract; this change introduces no new concurrency exposure.
- **Branch mismatch.** The halted change's branch is recorded implicitly by being the epic's active
  feature branch; `/ptp:backlog-continue` runs the standard `ptp-branch-guard` no-op check (it must
  already be on that branch, since the halt itself left the session there) and refuses to proceed if
  HEAD is on the base branch, rather than silently switching branches.

## Impact

- **Affected spec capabilities**: `backlog` (new transition row, additive), and a new capability
  `backlog-continue` for the command/skill itself.
- **Backwards compatibility**: N/A — additive only. No existing schema field, transition, or command
  behavior changes.
- **Telemetry / docs**: no new telemetry write point (the command's own review-full/archive calls use
  their existing write points unchanged). `README.md`'s command table gains one row (tasks.md task).

## Success criteria

- With a backlog entry `blocked` and `changeEpics` non-empty for a halted change whose `tasks.md`
  still has unchecked tasks, `/ptp:backlog-continue` (bare) checks off the remaining tasks, re-runs
  validation/build/tests, runs review-full to convergence, archives the change, and the backlog entry
  reads `status: done` afterward — with `changeEpics`/`runBaseline` settled per the new transition
  row.
- With the same starting state, `/ptp:backlog-continue {issue text}` leaves the backlog entry
  `blocked` (no status transition), applies a fix pass driven by the issue text against the same
  change, and reports what changed and that it's waiting on another manual check — never running
  review-full or archive on that invocation.
- With zero or with more than one `blocked`+`changeEpics` entry present, `/ptp:backlog-continue`
  refuses, naming every candidate (or none), rather than guessing.
- `npx -y openspec validate 0038_01_backlog-continue-command --strict` passes.

## Source

Brainstorm: `openspec/changes/0038_01_backlog-continue-command/brainstorm.md` (this change's own
conversational design session — no separate `/ptp:brainstorm` artifact preceded it).
