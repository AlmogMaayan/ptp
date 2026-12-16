# Brainstorm — 0054_04_stages-record-apply-and-archive

*Produced by `superpowers:brainstorming` in the autonomous mode `/ptp:plan` mandates (no clarifying
questions; assumptions documented below instead of asked).*

## Context

Slice `0054_02_rename-review-markers-to-stages` moves the per-change durable marker folder from
`openspec/changes/<id>/reviews/` to `openspec/changes/<id>/stages/`, keeping one JSON file per review
kind (`brainstorm.json`, `plan.json`, `prd.json`, `code.json`). That rename is purely mechanical: after
it lands, the folder is called `stages/` but still only answers *"did review converge?"*.

This slice is the other half — the additive schema widening that earns the new name. Today a reader who
wants to know *"what stage is this change at?"* has to infer it: `/ptp:status` derives apply progress by
counting `tasks.md` checkboxes and has no signal at all for "was this change archived, when, and did the
spec sync happen". Nothing durable records the apply run's own verdict, even though the apply executor
already computes one (`agents/ptp-apply.md` returns `stageReached ∈ {completed, blocked, failed}`, which
`workflows/ptp-full-apply.js` reads through `APPLY_SCHEMA` and then discards).

## Assumptions (autonomous mode — not asked, chosen)

1. **`stages/` exists with per-stage-kind JSON files after `0054_02`.** Its files keep the existing field
   set (`kind`, `terminalState`, `reviewers`, `iterations`, `minSeverity`, `timestamp`, plus `gateState`
   / `fingerprint` on `code.json`), and `kind` still matches the file basename.
2. **The rename slice does not itself add kinds.** New stage kinds are this slice's job.
3. **Sibling slices `0054_01`, `0054_03`, `0054_05` are not read.** Any statement about the code-review
   skip predicate here is a *preservation* statement ("unchanged"), never a redefinition.

## Options considered

### A. New stage-kind files alongside the review markers — `stages/apply.json`, `stages/archive.json` (chosen)

One file per stage, same shape as today's markers, `kind` matching the basename. Writers append files;
no existing file changes shape; a reader that knows nothing about the new kinds sees files it ignores.

- **Risk:** low. Purely additive; no existing reader keys on the *set* of files present.
- **Reversibility:** high — delete the writes, the files become inert.
- **Blast radius:** the apply executor, the archive flow, and `/ptp:status`'s renderer.

### B. A single `stages/index.json` recording every stage in one document

One file, one read, easy to render as a table.

- Rejected: it makes every writer a *read-modify-write* participant on a shared file. Today's writers are
  independent processes (a review loop, an apply agent inside a workflow, an archive subagent), and the
  existing atomic write-temp-then-rename protocol gives per-file last-write-wins safety only because each
  writer owns its own file. A shared index re-introduces lost-update races the current design avoided,
  for a cosmetic gain. It would also force `0054_02`'s mechanical move to become a data migration.

### C. Derive apply/archive state entirely from existing evidence (checkbox tally, folder location)

No new files at all: apply state from `tasks.md`, archive state from whether the folder sits under
`openspec/changes/archive/`.

- Rejected as the *whole* answer, but **adopted as the authority rule**. Derived evidence cannot express
  *why* an apply stopped (`blocked` vs `failed` vs simply "not finished yet"), nor when an archive
  happened or whether specs were synced. But it is more trustworthy than a record for the facts it does
  cover — so the design keeps derived evidence authoritative and makes the stage record a *supplement*.

**Chosen: A, with C's authority rule.** Additive files, and where a stage record and derived evidence
disagree, derived evidence wins and the record renders as a note.

## Key design decisions

1. **Reuse the apply executor's existing vocabulary.** `stages/apply.json`'s `terminalState` is exactly
   `completed | blocked | failed` — the enum `APPLY_SCHEMA` already validates. No new vocabulary is
   invented; the record simply persists a verdict that is currently thrown away.
2. **The apply record is written by the apply *executor*, not by `ptp-full-apply`.** The `ptp-full-apply`
   skill states plainly that *file I/O is impossible inside a workflow script*, so the workflow cannot
   write it. The `ptp:ptp-apply` agent (workflow path) and the `/ptp:apply` subagent (direct path) both
   have Write and both know their own terminal verdict — they are the writers, which also means the
   record exists on both paths rather than only under `/ptp:full-apply`.
3. **The archive record is written *after* a successful archive, into the archived folder.** Writing it
   before the move would leave a lying `archived` record on an active change whenever a gate refuses. So
   `/ptp:archive` writes `<archive-location>/stages/archive.json` once the CLI reports success. Its
   `terminalState` has exactly one value, `archived`: a refusal writes nothing.
4. **Tolerant read is a first-class rule, not an error path.** Absent file, unreadable file, bad JSON,
   `kind` mismatching the basename, or an unrecognized `terminalState` all degrade to **unknown**. A
   reader never errors, never repairs, never blocks.
5. **Strictly non-deciding.** Only `stages/code.json`, through its existing six-condition predicate, may
   authorize skipping `/ptp:review-full`. No apply or archive record gates anything, and neither carries a
   fingerprint — a fingerprint exists to prove a review still describes current code, and no such claim is
   being made for a lifecycle stage.
6. **Home for the contract: a new `stage-records` capability.** The stage family now spans review, apply,
   and archive writers, so it outgrows the `review-loop` capability that currently houses it. A new
   capability lets this slice be purely additive against a spec `0054_02` is concurrently editing.

## Risks

- **Concurrent-slice collision.** `0054_02` edits `review-loop` and `status` for the rename. Mitigation:
  this slice adds new requirements rather than restating `0054_02`'s, touching exactly one existing
  requirement (`status`'s row list, which names no paths and so is not part of the rename).
- **A stale `apply.json` after later work.** An apply record can outlive the state it described. Mitigation
  is decision 3's authority rule: the checkbox tally decides the apply row, the record only annotates it.
- **Archive-time write failure.** Non-fatal by construction: the archive already succeeded; the missing
  record degrades to unknown.

## Success criteria

A reader of a change folder can answer "what stage is this at, and did it converge" from `stages/` alone;
every new entry is optional and non-deciding; `/ptp:status` renders the fuller picture while writing
nothing.
