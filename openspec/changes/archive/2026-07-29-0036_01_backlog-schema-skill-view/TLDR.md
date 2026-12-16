# TLDR — 0036_01_backlog-schema-skill-view

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Define the JSON format for a backlog of future epics, give it an owner skill that
holds the schema, IO, id allocation, validation, and ready-set rules in one place — and ship exactly
one consumer, a read-only `/ptp:backlog` view that never writes anything.

## What changes

- New `openspec/backlog.json` **format** — `{ version, epics[] }`, each epic carrying id, title,
  description, status, its dependency edges and their rationale, the ptp change ids a run produced,
  and the crash-recovery bookkeeping fields. The file itself is **not created by this change**; it
  appears the first time a future writer runs.
- Backlog ids are backlog-native `BK-0001`, `BK-0002`, … — deliberately **not** ptp epic numbers, so
  `ptp-change-selector` is untouched and one backlog epic can map to several change epics.
- New `ptp-backlog` skill owning: where the file lives, the schema and its version gate, whole-file
  read-modify-write IO (tolerant read, canonical write, unknown keys preserved, an unparseable file
  never overwritten), `BK-NNNN` allocation, nine named validation problem codes, and the ready-set
  definition plus its deterministic order.
- New read-only `/ptp:backlog` command showing entries, statuses, the ready set in run order, stale
  `in-progress` flags, provisional change-epic links, and validation problems. Takes no argument, runs
  no branch guard, creates no file — not even the backlog file.
- Zero writers ship in this change. Adding entries, dependency detection, editing, crash recovery, and
  the runner are the three sibling slices.

## Surface area

**Files**
- `skills/ptp-backlog/SKILL.md` — added — the whole backlog file contract.
- `commands/backlog.md` — added — the read-only view.
- `openspec/changes/0036_01_backlog-schema-skill-view/specs/backlog/spec.md` — added — new capability.
- `README.md` — modified — command-catalog entry, Quick-reference line, skills-table row, version history.
- `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — modified — patch bump to 0.2.13.
- `openspec/backlog.json` — **deliberately not added** — created on demand by a future writer.

**Classes / components**
- `ptp-backlog` — added — new shared skill; a prose contract with no side effects.
- `/ptp:backlog` — added — read-only command, not wrapped in `ptp-run-at-model`.

**Methods / functions**
- None.

**Models / data**
- `openspec/backlog.json` v1 — schema defined — thirteen fields per epic entry, five statuses
  (`pending`, `in-progress`, `done`, `blocked`, `cancelled`), and a three-valued `attribution`
  provenance marker on each recorded change-epic link.
