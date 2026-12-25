---
name: ptp-archive-force
description: Own force-archiving, bypassing the archive gates while still syncing delta specs
---

# ptp-archive-force — gate-bypassing force-archive protocol

## Purpose

**Model dispatch target.** `/ptp:archive-force` runs this skill's work at `sonnet.medium` via `ptp-run-at-model` (`skills/ptp-run-at-model/SKILL.md`), which owns the spawn-and-relay mechanics and requires its caller to supply the target. This names the target only; it restates none of that contract.

This is the gate-bypass escape hatch for abandoned or superseded changes that cannot pass `/ptp:archive`'s two gates. It archives (moves to `openspec/changes/archive/` and syncs delta specs) without requiring tasks to be complete or `openspec validate --strict` to pass.

**`/ptp:archive` stays the default safe path.** This skill is invoked only by `/ptp:archive-force` — an explicit escape hatch, never the default archive route.

## Inputs

This skill receives from the calling command `/ptp:archive-force`:

- **`resolved-ids`** — an ordered list of change folder names (story order) already resolved via the `ptp-change-selector` skill. Do **not** re-resolve the selector grammar here; ids arrive fully resolved.
- **`covered-epics`** — the epics the selector covers for the closing step, per the `ptp-change-selector`
  §5 archive-family resolution: `epic:XXXX`/bare-container-id cover that one epic, `epic:all` (an empty
  selector resolves exactly as `epic:all`) covers every epic with a container, and a story selector
  covers no extra epic.

## Gate-bypass contract

For every change in `resolved-ids`, this skill:

- **Does NOT** block on unchecked `- [ ]` items in `tasks.md`.
- **Does NOT** block on `openspec validate --strict` failure.

These gates are bypassed by design. They are still **reported** per change (see Reporting), but they never prevent archiving.

## Scope line

Before the first archive, for every selector, print the full resolved id list, plus any
`covered-epics` epic that has a container and no active story (a lone-container epic) — named as a
closing-step candidate, not a change to archive. The line is information only: never wait for a
reply, and proceed immediately with that same already-resolved list.

## Per-change procedure

Process each id in `resolved-ids` in the given (story) order. **Continue on error** — a failure on one change does not abort the rest; record it and proceed.

For each `<id>`:

### a. Compute the bypassed-gate report (record only — not a blocker)

1. Count unchecked items: read `openspec/changes/<id>/tasks.md` and count lines matching `- [ ]`. Record this count.
2. Capture validation errors: run `npx -y openspec validate <id> --strict` and capture any output. Record the errors. This run is **for reporting only** — a non-zero exit does not stop the archive.

### b. Archive via CLI

- Check whether `openspec/changes/<id>/specs/` contains at least one delta `<capability>/spec.md` file (search recursively — deltas always live one level down at `specs/<capability>/spec.md`, never directly in `specs/`).
  - If it does: `npx -y openspec archive <id> --yes`
  - If it does not: `npx -y openspec archive <id> --yes --skip-specs`
- On CLI success: record the archive location and whether specs were synced.

### c. Fallback on CLI rejection

If the CLI exits non-zero (rejects the change — e.g. a legacy name not starting with a letter, or a structural issue), perform a **best-effort manual move**. To guarantee the main specs are **never half-synced**, do this in two phases — **dry-run every delta before writing any**:

1. **Dry-run phase (no writes).** For every delta spec at `openspec/changes/<id>/specs/<capability>/spec.md`, check that it can be mechanically applied to `openspec/specs/<capability>/spec.md` (ADDED/MODIFIED/REMOVED/RENAMED markers parse cleanly; a pure-ADDED delta with no existing main spec would become a new canonical spec at that path). Do **not** write anything in this phase.
   - **If any delta is malformed and cannot be mechanically applied**: abort the fallback for this change **before any write**. Record it as a **per-change failure**, leave the change folder in place (do not move it) and leave all main specs untouched, and skip to the next id. Warn clearly. (Because nothing was written, no main spec is half-synced even when an earlier delta in the same change applied cleanly in the dry run.)
2. **Apply phase.** Only if every delta passed the dry-run (or there are no spec deltas): apply each delta to its `openspec/specs/<capability>/spec.md`, then move `openspec/changes/<id>` → `openspec/changes/archive/<YYYY-MM-DD>-<id>` (today's date; **fail clearly if the target already exists** — do NOT overwrite or merge into it; record this change as a per-change failure and leave the folder in place). Warn that the CLI rejected the change and the manual fallback was used.

### d. Stage record

On success — either route — write the same post-success `archive` stage record `/ptp:archive` writes, into
the **archived** folder only and never into the pre-move change folder. Run
`node scripts/ptp-stage-record.js write --folder <absolute archive location> --kind archive`, the script
being named relative to the ptp checkout, with one JSON object on stdin: `terminalState: "archived"`,
`dispatch` (filled per `skills/ptp-run-at-model/references/dispatch-record.md`), and — when known —
`archivedTo` and `specsSynced`. The script adds `kind` and `timestamp`. Never write a script of your own
for a record. A Codex main run may start outside the ptp checkout, so a Codex work prompt carries the
script's absolute path. The record carries **no** force-archive marker: nothing in it distinguishes a
force-archive from a gated one. A failed resolution or run is reported, with the script's reason, and does
not change the archive's outcome.

## Closing step

**Read `commands/archive.md` in full before running this step** — "step 8" below refers to that file's
numbered step, and driving it from this pointer alone, without having read `commands/archive.md`, risks
silently skipping part of it.

After the per-change procedure above finishes processing every id in `resolved-ids` — the main run —
run `/ptp:archive` step 8 ("Close epic containers") once, over `covered-epics`. It runs in the outer
session, spawns nothing, and checks every epic with a story this run archived plus every
`covered-epics` epic with a container and no active story, moving each eligible container to
`openspec/changes/archive/archive_00/<YYYY-MM-DD>-<container-id>` per that step's move rule. A container failure is a
per-epic failure, reported alongside the change results, and never reopens or affects a change already
archived by the main run above.

## Reporting

### Per-change report (after each id is processed)

- Archive location (e.g. `openspec/changes/archive/2026-06-03-<id>`) or FAILED.
- Specs synced (list of capabilities) or skipped (no spec deltas) or FAILED (malformed delta).
- Bypassed gates:
  - Tasks: `N unchecked items` (or `0 — tasks complete`).
  - Validation: list of captured errors (or `passed`).

### End-of-run summary

- Total processed, succeeded, failed.
- For any failed id: the id and the reason for failure.
- One container line per checked epic from the closing step: its target, or why it stayed or failed.

## Hard rules

- **Never delete** a change — archive means move to `openspec/changes/archive/`, not removal.
- **Never silently skip a real spec sync.** Use `--skip-specs` only when `openspec/changes/<id>/specs/` contains no delta `<capability>/spec.md` file (searched recursively), and report it.
- **On a malformed delta, do NOT half-sync** the main spec. The manual fallback dry-runs every delta before writing any, so a malformed delta aborts the change with all main specs untouched (even if an earlier delta in the same change applied cleanly in the dry run). Record the change as a per-change failure and leave the folder in place.
- **Always report bypassed gates** — force is never silent.
- **Never ask a scope question.** Print the scope line and proceed with the already-resolved list.
- **`/ptp:archive` remains the default safe path.** `/ptp:archive-force` is the explicit escape hatch — it is never the default archive route.
- **Continue on error** across a batch — a per-change failure does not abort remaining changes.
