# TLDR — 0042_01_drop-dependency-graph

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Delete the epic-dependency feature from the backlog outright — the three
`dependsOn` / `dependencyEvidence` / `dependencyRejected` fields, the five-phase detection contract,
the four graph problem codes, and every rule downstream of them — while the backlog is still a local
JSON file, leaving a ready set that is simply *the `pending` entries in ascending `BK-NNNN` order*.

## What changes

- **Schema: thirteen fields → ten.** `dependsOn`, `dependencyEvidence`, and `dependencyRejected` are
  removed. `version` stays `1` — this narrows the schema rather than widening it, and firing the
  version gate would brick older ptp against a file it can still read.
- **Validator: nine problem codes → five.** `unknown-id`, `self-edge`, `cycle`, and
  `depends-and-rejected` go, because their only inputs were the three deleted fields (including
  `dependencyEvidence`'s **keys**, which `unknown-id` also read). Left: `unparseable-file`,
  `unsupported-version`, `malformed-file`, `duplicate-id`, `malformed-entry`.
- **The fatal/structural split survives**, with the graph half of "structural" removed. Withholding
  the ready set on a structural problem is now *more* load-bearing, not less: `status` alone carries
  the entire readiness predicate, and `duplicate-id` alone decides what heads the id order.
- **"The five writer-eligible structural defects" → "the writer-eligible structural defect"**,
  singular: just a `malformed-entry` on a non-`id` field. The writer-eligibility rule itself is
  unchanged, and still exists so `/ptp:backlog-edit` can repair an out-of-enum `status`.
- **Ready set:** an entry is ready when its `status` is `pending`. No satisfaction table, no predicate
  over another entry's status, **no topological pass**. The *observable* order is unchanged
  (ascending numeric id) — the topological pass never constrained order within a ready set anyway.
- **Detection is deleted in full** — all five phases, the write-target filter, the atomic cycle check,
  the additive-only prohibitions, the evidence-provenance convention, and the report obligation.
  `/ptp:backlog-add` now writes exactly one entry and touches no other.
- **`/ptp:backlog-edit`: eight steps → seven, four mutation classes → three** (field edits, status
  transitions, recovery dispositions). Edge add/remove, the rejection settle, the evidence delete, and
  the re-add clear are all gone.
- **Guards: four → three.** Guard 3 — the `cancelled` → `pending` inversion refusal, whose predicate
  is literally *"any entry listing this id in `dependsOn`"* — is deleted, so row 7 becomes
  unconditional. The three survivors keep every requirement they enforce and lose only the "unblocks
  dependents" half of their rationale; the surviving halves (applied-but-unreviewed code on the
  branch; no durable proof of a human's manual verification) were always the load-bearing ones. They
  are **renumbered 1–2–3**, so the resume row's guard is cited as guard 3 rather than guard 4 — a
  label rename across six files, with row numbers untouched.
- **`/ptp:backlog-run`: six terminal states → four.** Blocked-predecessor starvation and structural
  starvation both go: their shared premise — *the ready set is empty **and** `pending` entries remain*
  — is now a contradiction. Left: `halted`, `rounds exhausted`, `file-defect halt`, `under-supply`.
  The remaining-ready count collapses from two derivations to one, since processing an epic can no
  longer promote another.
- **`/ptp:backlog`** loses its `dependsOn` cell and its unsatisfied-blockers cell, and renders nothing
  in their place.
- **Legacy files are preserved, not migrated.** The three field names simply stop being recognized, so
  `ptp-backlog`'s existing unrecognized-key rule keeps each key's name and complete value through
  every write (the *data*, not the file's layout — the document is still reserialized canonically). **Behavior
  change worth knowing:** they are ignored *including for readiness*, so a backlog that previously ran
  in a dependency-derived order will now run in id order. The release note says so plainly.

## What deliberately does *not* change

`blocked` as a status (it comes from a non-converged `/ptp:full`, never from a dependency), the whole
of `/ptp:backlog-continue`, `changeEpics` / `attributionWarnings` / `runBaseline`, the entire
recovery-and-reconciliation machinery, the version gate, the IO protocol, id allocation, and the
unrecognized-key rule. And nothing GitHub: no config key, no MCP, no board. The backlog is still
`openspec/backlog.json`.

This is slice 1 of 4 in epic 0042 and has no dependencies — it runs first, while the store is still a
file, so the later GitHub-Projects migration carries a smaller contract.

## Surface area

**Files**

- `skills/ptp-backlog/SKILL.md` — modified (the largest edit: schema, canonical write, validator,
  split, writer eligibility, ready set, the whole *Dependency detection* section deleted, guard 3
  deleted, guards 1–2 rationale, frontmatter)
- `commands/backlog-add.md` — modified
- `commands/backlog-edit.md` — modified
- `commands/backlog.md` — modified
- `skills/ptp-backlog-run/SKILL.md` — modified
- `skills/ptp-backlog-continue/SKILL.md` — modified
- `README.md` — modified (four catalog entries, Quick-reference lines, the three backlog Skills-table
  rows, one new version-history row)
- `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — patch version bump only
- `openspec/changes/0042_01_drop-dependency-graph/specs/backlog/spec.md` — new delta
  (11 `REMOVED`, 13 `MODIFIED`)
- `openspec/changes/0042_01_drop-dependency-graph/specs/backlog-run/spec.md` — new delta
  (8 `MODIFIED`)
- `commands/backlog-continue.md` — modified, **label only** (two "guard 4" citations → "guard 3")
- Untouched on purpose: `commands/backlog-run.md`, `openspec/specs/backlog-continue/spec.md`, and
  `openspec/backlog.json` (which does not exist in this repository and is not created here)

**Classes**

None. This is a prose-artifact repo — the deliverables are markdown skill, command, spec, and README
text.

**Methods**

None.

**Models**

None in the programming sense. The one **data** shape that changes is the backlog entry object in
`openspec/backlog.json`, which goes from thirteen recognized fields to ten: `dependsOn`,
`dependencyEvidence`, and `dependencyRejected` are removed from the recognized set and, in any
existing file, demoted to preserved-but-ignored unrecognized keys. The schema `version` stays `1`, and
no migration is performed.
