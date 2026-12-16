# Brainstorm — 0060_06_workspace-scoped-backlog-board

## Decision

Make the board **one per workspace root**, not one per repo, and pin the workspace for the length of a
run. Three moves: (1) `ptp-github-projects-gh`'s two forgiving layered readers
(`skills/ptp-github-projects-gh/SKILL.md:83-98`, `:130-140`) resolve the `backlog.*` keys through
slice 02's **three-layer** merge — global, repo root, workspace root — preserving all four
load-bearing properties at `:115-124` and still reading the retired `backlog.mcpServer` (`:260-267`)
at **no** layer. (2) `ptp-backlog`'s store sentence, today "one board per repository"
(`skills/ptp-backlog/SKILL.md:53`, `openspec/specs/backlog/spec.md:707`), becomes one board per
**workspace root**, so a second product in the same repo gets its own board with no repo-level edit.
(3) The runner surfaces bind **one** resolved workspace per invocation, used by every later read,
write, snapshot and diff:
`ptp-backlog-run`'s ready-set loop plus its change-folder snapshot and diff
(`skills/ptp-backlog-run/SKILL.md:496`), `ptp-backlog-continue`'s change-folder lookup
(`skills/ptp-backlog-continue/SKILL.md:232`), and `ptp-backlog`'s `runBaseline` reconciliation
(`skills/ptp-backlog/SKILL.md:188`).

## Alternatives

- **Persist the workspace root on the entry (a new schema field).** Rejected: the entry model is v1
  with every field deliberately defined up front (`skills/ptp-backlog/SKILL.md:191-199`), a new field
  is a version bump, and the gate refuses a marker `> 1` on every read *and* write (`:241-250`).
  `ptp-backlog-continue` already meets the analogous unpersisted-branch case as a documented sharp edge
  (`skills/ptp-backlog-continue/SKILL.md:216-225`); this slice follows that precedent.
- **Add the workspace root to the preflight memo key.** Rejected: memoization keys on the *resolved
  board identity* (`openspec/specs/github-projects-gh/spec.md:183`), and two workspaces resolving the
  same owner/number are the same board — the key is already correct once resolution is workspace-scoped.
- **Re-resolve the workspace per loop iteration**, mirroring the mandated per-iteration store re-read.
  Rejected: that re-read exists to catch hand edits to the *store*
  (`skills/ptp-backlog-run/SKILL.md:296-310`); re-resolving the workspace would let a mid-run directory
  change or config edit repoint the board between epics — exactly the drift this slice forbids.

## Assumptions

- Slice 02 publishes the three-layer merge through `ptp-workspace` with the same forgiving,
  key-by-key posture, and slice 04 anchors every `openspec/…` literal at the resolved workspace root —
  both stated as contract by the epic, neither re-specified here.
- One ptp invocation runs against exactly one workspace, so binding once closes mid-run drift; the
  cross-invocation case is disclosed, not prevented.
- Deltas are **ADDED** wherever a sibling slice might also target the requirement, so no two
  concurrently-planned slices emit competing `MODIFIED` blocks. The one `MODIFIED` here — the
  per-repository store sentence — is owned by no other slice.
