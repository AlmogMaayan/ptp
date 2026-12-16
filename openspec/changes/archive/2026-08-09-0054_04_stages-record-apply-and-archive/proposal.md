# 0054_04_stages-record-apply-and-archive

## Why

After `0054_02` renames `openspec/changes/<id>/reviews/` to `stages/`, the folder carries a lifecycle
name but still answers only one question — *"did review converge?"*. This slice adds the apply and
archive stage entries that earn the name, so a single durable folder answers *"what stage is this change
at, and did it converge?"* without inventing any new gate.

## What Changes

- Define a **stage-record family**: `openspec/changes/<id>/stages/<stage>.json`, one file per stage kind,
  with a shared record shape (`kind`, `terminalState`, `timestamp`, plus per-kind extras) and a closed
  per-kind `terminalState` vocabulary.
- Add two stage kinds beyond the existing review kinds (`brainstorm`, `plan`, `prd`, `code`):
  **`apply`** and **`archive`**.
- `stages/apply.json` is written by the **apply executor** — the `ptp:ptp-apply` workflow agent and the
  `/ptp:apply` subagent — at its terminal point, with `terminalState ∈ {completed, blocked, failed}`,
  reusing the enum `workflows/ptp-full-apply.js`'s `APPLY_SCHEMA` already validates.
- `stages/archive.json` is written by the archive flow (`commands/archive.md` — both its CLI and its
  manual-fallback path — and, inheriting it unchanged, Phase A of
  `skills/ptp-archive-and-deploy/SKILL.md` and the force path in `skills/ptp-archive-force/SKILL.md`)
  **only after a successful archive**, into the archived change folder, with the single `terminalState`
  value `archived`.
- Define a **tolerant-read rule**: an absent, unreadable, malformed, kind-mismatched, or unrecognized
  stage entry degrades to **unknown** — never an error, never a block, never a repair.
- Teach `/ptp:status` to render the fuller picture: two new rows (**code review**, **archive**) and a
  supplementary note on the existing apply rows, all strictly read-only. Because the archive record only
  ever exists in the archived folder, the archive row also falls back to
  `openspec/changes/archive/<YYYY-MM-DD>-<id>/`, and an explicit id with no active folder renders from
  there — a directed per-id lookup that leaves the bare-`/ptp:status` active-change enumeration untouched.
- Restate that `openspec archive` carries the whole `stages/` folder along, exactly as it carried
  `reviews/`.
- Keep every new entry **strictly non-deciding**: only `stages/code.json`, via the existing six-condition
  predicate, may ever authorize skipping `/ptp:review-full`.

## Context

The durable per-change marker folder was introduced by `0014_02` as a review-convergence artifact and
lives today at `openspec/changes/<id>/reviews/`, with one JSON file per review kind. Its contract — the
record fields, the atomic write-temp-then-rename protocol, the archive carry-along, and the `kind = code`
fingerprint and six-condition skip predicate — is specified in `openspec/specs/review-loop/spec.md`, and
read by exactly two `/ptp:status` rows (`commands/status.md` Step D-review,
`openspec/specs/status/spec.md`). Slice `0054_02` renames that folder to `stages/` without changing what
it records.

Everything outside review is currently *inferred* or *lost*. `/ptp:status` derives apply progress by
counting `tasks.md` checkboxes and has no signal whatsoever for archive. Meanwhile the apply executor
already computes a real verdict — `agents/ptp-apply.md` returns `stageReached ∈ {completed, blocked,
failed}`, validated by `APPLY_SCHEMA` in `workflows/ptp-full-apply.js:90` — and that verdict is consumed
once by the workflow's halt gate and then discarded. Archive is likewise silent: `commands/archive.md`
moves the folder and syncs specs, leaving behind no record of when it happened or whether `--skip-specs`
was used.

The gap is therefore a *vocabulary* gap, not a mechanism gap. The write protocol, the folder, the archive
carry-along, and the tolerant-read posture all already exist for review kinds; this slice widens the
family to two more kinds and gives the existing reader something more to render.

## Goals

- A reader of `openspec/changes/<id>/stages/` can determine, for each of six stage kinds, whether that
  stage ran and what terminal state it reached — or that it is **unknown**.
- The apply executor durably records its own terminal verdict at both entry points (`/ptp:apply` and the
  `/ptp:full-apply` workflow agent) using the vocabulary it already returns.
- A successfully archived change carries a `stages/archive.json` recording when it was archived, where it
  moved to, and whether spec deltas were synced or skipped.
- `/ptp:status` renders a nine-row lifecycle table including a code-review row and an archive row, while
  writing nothing and erroring on nothing.
- Every stage entry added here is provably non-deciding: no gate, guard, or skip anywhere keys on it.

## Non-goals

- **No fingerprints on non-code stages.** `fingerprint` remains a `code.json`-only field.
- **No change to review convergence, review eligibility, or the six-condition code-review skip
  predicate.** This slice may not widen, narrow, or restate that predicate.
- **No new gates.** Nothing refuses, halts, skips, or branches on `stages/apply.json` or
  `stages/archive.json`.
- **No shared index file and no migration.** Existing markers are untouched; new kinds are new files.
- **No rename work.** The `reviews/` → `stages/` move belongs to `0054_02`.
- **No archive-failure record.** A refused or failed archive writes nothing.
- **No `/ptp:status` write capability.** Its read-only posture is absolute and unchanged.

## Alternatives considered

1. **A single `stages/index.json` recording every stage** *(rejected)*. One file, one read, trivially
   renderable. But it turns every writer into a read-modify-write participant on a shared document.
   Today's writers are independent processes — a review loop, an apply agent inside a workflow, an
   archive subagent — and the existing atomic write-temp-then-rename protocol is safe precisely because
   each writer owns its own file. An index re-introduces lost-update races for a cosmetic gain, and would
   turn `0054_02`'s mechanical move into a data migration. *Risk: high; reversibility: low; blast radius:
   every existing writer.*
2. **Derive apply and archive state entirely from existing evidence** — the checkbox tally and whether
   the folder sits under `openspec/changes/archive/` — *(rejected as the whole answer, adopted as the
   authority rule)*. Derived evidence cannot distinguish `blocked` from `failed` from "not finished yet",
   and cannot say when an archive happened or whether specs synced. But it is more trustworthy than a
   record for the facts it does cover, so the chosen design keeps derived evidence **authoritative** for
   the apply rows and demotes the record to a supplementary note. *Risk: low; effort: zero; but it does
   not meet the goal.*
3. **Write `stages/archive.json` before invoking `openspec archive`** *(rejected)*. Simpler — one write,
   no post-move path resolution, and the CLI's own move carries the file along. But an archive gate can
   refuse *after* the write, leaving a lying `archived` record on a still-active change; every reader
   would then need a "verify the folder actually moved" caveat. Writing after success costs one extra
   path resolution and can never lie. *Risk of the rejected option: a permanently wrong durable record.*
4. **Extend the `review-loop` capability rather than adding a `stage-records` capability** *(rejected)*.
   The family now spans review, apply, and archive writers, so it has outgrown a capability named for the
   review loop; and `0054_02` is concurrently editing `review-loop`, so restating its requirements here
   would manufacture a merge conflict over text this slice does not mean to change.

## Design

**Record shape.** Every file in `stages/` is a JSON object carrying at minimum `kind` (matching the file
basename), `terminalState` (from that kind's closed vocabulary), and `timestamp` (ISO-8601 UTC). Review
kinds additionally carry their existing `reviewers` / `iterations` / `minSeverity` (and `gateState` /
`fingerprint` for `code`), unchanged. `apply` adds optional `tasksChecked` / `tasksTotal` /
`validationPassed` / `writer`; `archive` adds optional `archivedTo` / `specsSynced` / `writer`.

**Vocabulary.** Six kinds in two families:

| Kind | File | `terminalState` values | Writer |
|---|---|---|---|
| brainstorm | `stages/brainstorm.json` | `converged` \| `cap-reached` | review loops / `-full` orchestrators (unchanged) |
| plan | `stages/plan.json` | `converged` \| `cap-reached` | review loops / `-full` orchestrators (unchanged) |
| prd | `stages/prd.json` | `converged` \| `cap-reached` | review loops / `-full` orchestrators (unchanged) |
| code | `stages/code.json` | `converged` \| `cap-reached` | review loops / `-full` orchestrators (unchanged) |
| **apply** | `stages/apply.json` | `completed` \| `blocked` \| `failed` | the apply executor |
| **archive** | `stages/archive.json` | `archived` | the archive flow, post-success |

**Writers.** The apply record is written by the *executor*, not the orchestrator:
`skills/ptp-full-apply/SKILL.md` states that file I/O is impossible inside a workflow script, so
`workflows/ptp-full-apply.js` cannot write it. The `ptp:ptp-apply` agent (`agents/ptp-apply.md`) and the
`/ptp:apply` subagent (`commands/apply.md`) both hold Write and both reach a terminal verdict — so the
record exists on both entry points rather than only under `/ptp:full-apply`. Only the agent returns
`stageReached` verbatim; the direct path derives the same three-value state from the same definitions via
the mapping stated in `design.md` §4.1. The archive record is written
by `commands/archive.md` step 6 (and therefore by `skills/ptp-archive-and-deploy/SKILL.md` Phase A, which
*is* the `/ptp:archive` flow) after the CLI reports success, into `<archive-location>/stages/archive.json`.

**Write protocol.** Every new writer reuses the existing atomic write-temp-then-rename protocol: serialize
to a uniquely named temp file in the same `stages/` directory, then replace via a replace-if-exists rename
only once the complete write succeeds; on failure, clean up the temp file and leave any live file
untouched. A stage-record write failure is reported and never changes the terminal state the writer
already reached.

**Tolerant read.** A reader resolves a stage to **unknown** when the file is absent, unreadable, not valid
JSON, missing `terminalState`, carrying a `terminalState` outside that kind's vocabulary, or carrying a
`kind` that does not match the file basename. Unrecognized *extra* fields and unrecognized *extra files*
in `stages/` are ignored, not errors. **Unknown never blocks and never crashes a reader.**

**Status rendering.** `commands/status.md` grows from seven rows to nine: a **code review** row reading
`stages/code.json` and an **archive** row reading `stages/archive.json`, both rendered through the same
prefer-the-record / fall-back-to-unknown decision the two review rows already use. The existing **apply**
and **apply completed** rows keep their checkbox-tally derivation verbatim — `stages/apply.json`
contributes only a note in the Signal/Notes cell. The recommendation ladder is untouched.

**Non-deciding guarantee.** The stage-records capability states positively that no consumer may gate on
any stage entry other than `stages/code.json` through its existing six-condition predicate, and that no
kind other than `code` carries a fingerprint.

## Risks & edge cases

- **Stale `apply.json` after later edits.** An apply record can outlive the state it described. Handled by
  the authority rule: the checkbox tally decides the apply rows; the record is a note. No gate reads it,
  so staleness costs nothing.
- **Archive-time write failure.** The archive already succeeded when the write is attempted, so failure is
  non-fatal and reported; the entry simply reads as unknown.
- **Post-move path resolution.** If the archive location cannot be determined from the CLI's report, fall
  back to the deterministic `openspec/changes/archive/<YYYY-MM-DD>-<change-id>`; if that is not present
  either, skip the write and report it — never write the record to the pre-move path.
- **A refused archive.** Writes nothing, so no record ever claims an archive that did not happen.
- **A future kind a reader does not know.** Ignored as an extra file; readers enumerate the kinds they
  render rather than the files present.
- **Concurrent slice `0054_02` editing the same specs.** Mitigated by additive requirements — exactly one
  existing requirement is modified (`status`'s row list), and it names no marker paths.
- **`kind` mismatched to basename** (a mis-stamped or copied file). Treated as unknown for that row, so it
  can never render an authoritative-but-wrong cell.

## Impact

- **Affected specs:** new `openspec/specs/stage-records/spec.md` (created on archive, six ADDED
  requirements: the stage family, the vocabulary, the apply writer, the archive writer, the tolerant read,
  and the non-deciding boundary);
  `openspec/specs/status/spec.md` (one MODIFIED row list + three ADDED requirements: the two new rows'
  rendering, the apply-rows-stay-derived rule, and the read-only posture over `stages/`);
  `openspec/specs/archive-and-deploy/spec.md` (two ADDED requirements: the post-success record write,
  and the no-archive-gate-reads-a-stage-record rule);
  `openspec/specs/review-loop/spec.md` (two ADDED requirements: family membership, and no new review
  gate).
- **Affected files:** `commands/status.md`, `commands/archive.md`, `commands/apply.md`,
  `agents/ptp-apply.md`, `skills/ptp-archive-and-deploy/SKILL.md`, `skills/ptp-archive-force/SKILL.md`,
  `skills/ptp-review-loop/SKILL.md` (a family-membership note only — no predicate change),
  `skills/ptp-full-apply/SKILL.md` (a note that the workflow does not write the record).
- **Backwards compatibility:** fully additive. Change folders with no `stages/apply.json` or
  `stages/archive.json` — every change that exists today — read as unknown and behave exactly as now.
  No migration, no version bump, no rewrite of existing markers.
- **Telemetry / docs:** none beyond the plugin docs already covered by the edited command files.
- **Depends on:** `0054_02_rename-review-markers-to-stages` — this slice assumes `stages/` is the folder
  name. It must be applied after that slice.

## Success criteria

- `openspec/specs/stage-records/` exists after archive and defines six kinds, their `terminalState`
  vocabularies, the writers, the tolerant-read rule, and the non-deciding rule.
- `commands/status.md` documents a nine-row table including code-review and archive rows, and still
  declares itself strictly read-only with no branch guard.
- `commands/archive.md` documents the post-success `stages/archive.json` write, its non-fatal failure
  mode, and that it is skipped entirely on a refusal.
- `agents/ptp-apply.md` and `commands/apply.md` document the `stages/apply.json` write with the
  `completed | blocked | failed` vocabulary already used by `APPLY_SCHEMA`.
- No file in the repo gates, halts, skips, or branches on `stages/apply.json` or `stages/archive.json` —
  verifiable by grep.
- `npx -y openspec validate 0054_04_stages-record-apply-and-archive --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0054_04_stages-record-apply-and-archive\brainstorm.md`
- Design: `E:\git\AlmogMaayan\ptp\openspec\changes\0054_04_stages-record-apply-and-archive\design.md`
- Upstream contract read during planning: `E:\git\AlmogMaayan\ptp\openspec\specs\review-loop\spec.md`
  (marker family), `E:\git\AlmogMaayan\ptp\openspec\specs\status\spec.md`,
  `E:\git\AlmogMaayan\ptp\openspec\specs\archive-and-deploy\spec.md`,
  `E:\git\AlmogMaayan\ptp\workflows\ptp-full-apply.js` (`APPLY_SCHEMA`).

Part of splitting "Fix: /ptp:backlog-continue re-runs code review that /ptp:full already completed" into slices 0054_01_verify-review-gate-and-reconcile-marker-specs, 0054_02_rename-review-markers-to-stages, 0054_03_scope-code-fingerprint-to-change-footprint, 0054_04_stages-record-apply-and-archive, 0054_05_clarify-in-review-semantics. This slice depends on 0054_02_rename-review-markers-to-stages.
