# TLDR — 0054_04_stages-record-apply-and-archive

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** After `0054_02` renames `reviews/` to `stages/`, this slice adds the `apply` and
`archive` entries that earn the name, so one durable folder answers "what stage is this change at, and did
it converge" — with every new entry optional, tolerant, and unable to gate anything.

## What changes

- A six-kind stage vocabulary: `brainstorm`, `plan`, `prd`, `code` (unchanged review kinds) plus new
  `apply` and `archive` — one JSON file per kind, basename equals kind, no index file.
- `stages/apply.json` is written by the apply executor (the `ptp-apply` agent and the `/ptp:apply`
  subagent — not the workflow, which cannot do file I/O), reusing the existing
  `completed | blocked | failed` verdict.
- `stages/archive.json` is written only after a successful archive, into the archived folder, with the
  single state `archived`; a refused archive writes nothing.
- A tolerant-read rule: absent, malformed, or kind-mismatched entries degrade to **unknown** — never an
  error, never a block.
- `/ptp:status` grows from seven rows to nine (**code review**, **archive**), keeps the apply rows derived
  from the checkbox tally, and stays strictly read-only.
- An explicit non-deciding guarantee: only `stages/code.json`, via its existing six-condition predicate,
  may ever authorize skipping `/ptp:review-full`.

## Surface area

**Files**
- `openspec/specs/stage-records/spec.md` — added (on archive) — new capability owning the stage family.
- `openspec/specs/status/spec.md` — modified — nine-row table plus stage-record rendering rules.
- `openspec/specs/archive-and-deploy/spec.md` — modified — post-success archive record + carry-along.
- `openspec/specs/review-loop/spec.md` — modified — review markers are stage records; no new gate.
- `commands/status.md` — modified — two new rows, Step D-stage tolerant read, updated hard rules.
- `commands/archive.md` — modified — post-success record write on both archive paths.
- `commands/apply.md` — modified — direct-path apply record write.
- `agents/ptp-apply.md` — modified — workflow-path apply record write.
- `skills/ptp-full-apply/SKILL.md` — modified — notes the workflow is not the writer.
- `skills/ptp-archive-and-deploy/SKILL.md` — modified — Phase A inherits the write.
- `skills/ptp-archive-force/SKILL.md` — modified — force path writes the same record.
- `skills/ptp-review-loop/SKILL.md` — modified — family-membership note, no predicate change.

**Classes / components**
- None — this repository is a prompt/documentation plugin; no classes are added or changed.

**Methods / functions**
- None. `workflows/ptp-full-apply.js` is deliberately untouched: its `APPLY_SCHEMA` enum is reused as the
  apply vocabulary, and its halt gate keeps reading the returned value rather than the new file.

**Models / data**
- `stages/apply.json` — added — `kind`, `terminalState` (`completed|blocked|failed`), `timestamp`, plus
  optional `tasksChecked` / `tasksTotal` / `validationPassed` / `writer`.
- `stages/archive.json` — added — `kind`, `terminalState` (`archived`), `timestamp`, plus optional
  `archivedTo` / `specsSynced` / `writer`.
- Review-kind records — unchanged.
