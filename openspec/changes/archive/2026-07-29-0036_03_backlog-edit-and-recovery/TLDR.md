# TLDR — 0036_03_backlog-edit-and-recovery

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Add `/ptp:backlog-edit` — the one command that can change a backlog entry, move
it between statuses under the transition table's guards, and recover an entry left stranded
`in-progress` by a crashed `/ptp:backlog-run`, without ever letting a recovered epic silently re-run
or be marked done.

## What changes

- New `commands/backlog-edit.md`: one backlog id plus a free-text instruction, branch guard, one
  `ptp-run-at-model` main run, and **one** whole-file write per invocation — a refusal at any step
  leaves the file untouched.
- `skills/ptp-backlog/SKILL.md` gains two sections (additively): the status transition table with its
  guards, and the recovery/reconciliation machinery. The runner in `0036_04` reads the same table.
- Only the four user rows of the transition table are permitted; runner-only rows and anything absent
  from the table are refused, as is a status write that changes nothing.
- Resetting a `blocked` entry keeps the prior attempt's `changeEpics` and requires an acknowledgement
  that its unreviewed slices were resolved. Cancelling a `blocked` or stale `in-progress` entry
  carries the same guard, because `cancelled` unblocks dependents while `blocked` does not.
- Reviving a `cancelled` entry is refused while a dependent is already `in-progress` or `done` —
  with exactly two bypasses (drop the stale edge, or record the inversion in `notes`) and no third.
- Recovery: reconcile against `runBaseline` (additive, skips warned prefixes, never downgrades
  provenance), then gate on "holds any `changeEpics` id **or** any undispositioned warning" and
  require an explicit disposition — **claim** → `blocked`, **disown** → `pending` (withheld once a
  confirmed id exists), **rerun anyway** → `pending`, plus per-prefix **promote** / **dismiss** for
  warnings. Every settling edit clears `runBaseline` in the same write.
- No recovery path can produce `done` — nothing on disk proves code-review convergence after a crash.
- Re-detection re-runs after the user's own edge edits, only when a field detection reads changed,
  and never when the file as loaded carried a writer-eligible structural defect (which suppresses
  detection while the repair itself still lands). An already-present edge is a no-op settled ahead of
  the target-status check, not a refusal.
- README catalog entry and Quick-reference line for `/ptp:backlog-edit`.

## Surface area

**Files**
- `commands/backlog-edit.md` — added — thin entry point, argument grammar, step order, report rules.
- `skills/ptp-backlog/SKILL.md` — modified (additive) — transitions + guards, recovery + reconciliation.
- `openspec/changes/0036_03_backlog-edit-and-recovery/specs/backlog/spec.md` — added — eleven
  requirements covering edit, re-detection, edge rejection interplay, the transition table,
  the three guards, reconciliation, the availability table, never-`done`, and reporting/docs.
- `README.md` — modified — catalog entry, Quick-reference line, version-history entry.
- `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — modified — patch version bump.

**Classes / components**
- None. No new skill and no new workflow; `ptp-backlog` is extended, and `ptp-change-selector`,
  `ptp-run-at-model`, `ptp-branch-guard`, `ptp-codex-mode`, and `ptp-parallel-fanout` are untouched.

**Methods / functions**
- None.

**Models / data**
- No schema change. Existing entry fields gain their edit-side write rules: `status` (the four user
  transitions), `dependsOn` / `dependencyRejected` / `dependencyEvidence` (the rejection interplay),
  `changeEpics` (attribution promotion and provisional drop), `attributionWarnings` (promote /
  dismiss), `runBaseline` (the out-of-band clear), and `notes` (the durable inversion
  acknowledgement).
