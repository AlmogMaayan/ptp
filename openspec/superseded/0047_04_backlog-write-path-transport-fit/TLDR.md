# TLDR — 0047_04_backlog-write-path-transport-fit

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** The live GitHub Projects MCP transport can write exactly one of the backlog's ten
entry fields — `status` — so the write contract is narrowed to that, and every write it can no longer
perform becomes an explicit up-front refusal naming the missing affordance instead of a late failure.

## What changes

- **`/ptp:backlog-add` stops working.** `add_project_item` only *links an existing issue or pull request*
  and accepts no composed title or body, and the MCP namespace exposes no issue-creating tool at all. The
  command refuses before the branch guard, so no branch is cut. **Entries are added by hand on the board.**
- **`/ptp:backlog-run` stops working.** Its WRITE 0 sets `runBaseline`, which lives in the item body, which
  has no write route. It refuses at its preconditions — **before the branch guard and before any
  `/ptp:full`** — so no epic's code is ever applied that the backlog cannot record.
- **`/ptp:backlog-edit` becomes a status-only writer.** Every `title` / `description` / `notes` edit
  refuses, and so does every settling edit on a stale `in-progress` entry. What survives: `backlog ↔
  ready`, `blocked → ready`, `cancelled → ready`, cancellation from a non-stale source, and — crucially —
  the repair of an unset `Status`, which is what keeps a hand-added card fixable.
- **`/ptp:backlog-continue` survives its common case** and refuses only when a hand edit left `runBaseline`
  non-null; that refusal fires at target selection so no review-and-archive sequence is driven for nothing.
  Its issue-text fix pass writes no board state and is untouched.
- **A write-affordance table** is published in `ptp-backlog-write` — carrier → the concrete `projects_write`
  method that writes it, or nothing — and becomes the single authority on what is performable. A capability
  preflight verdict now means *the tools are callable*, never *this write will work*.
- **One new gate:** the affordance precheck, evaluated over **carriers to dispatch** (not planned fields) at
  the existing pre-dispatch-snapshot slot. It adds no stage, no journal outcome, and no verdict.
- **Nothing is deleted from the journal.** W1, `unresolved-create`, the `unidentified` row value, the
  creation scan, and the orphan repair are marked **unreachable by construction** — the same idiom the
  contract already uses for `committed-partial`. When the transport gains an affordance, **one table row
  flips** and the operations come back.
- The numeric `item_id` the transport takes is fixed as a **dispatch coordinate, never an identity** — the
  entry `id` stays the board node id.
- **No board setup change and no data migration.** Existing boards keep working for what survives.

## Surface area

**Files**

- `skills/ptp-backlog-write/SKILL.md` — modified — gains the affordance table, the precheck, the re-derived
  stages, the unreachability record, and the dispatch-coordinate rule; the `gh`-CLI justification is retired.
- `skills/ptp-backlog/SKILL.md` — modified — one added subsection: writer eligibility is not performability.
- `skills/ptp-backlog-run/SKILL.md` — modified — the pre-loop refusal; the terminal-state ladder is untouched.
- `skills/ptp-backlog-continue/SKILL.md` — modified — the resume write survives when its payload is vacuous.
- `commands/backlog-add.md` — modified — refuses before the branch guard.
- `commands/backlog-edit.md` — modified — the precheck between classification and the legality gate.
- `commands/backlog-run.md` — modified — a fourth aborting precondition.
- `commands/backlog-continue.md` — modified — the check at target selection and again at the snapshot.
- `README.md` — modified — states the surviving write surface and hand-added entries.
- `openspec/changes/0047_04_backlog-write-path-transport-fit/specs/{backlog,backlog-github-projects,backlog-run,backlog-continue}/spec.md`
  — added — the spec deltas.

**Classes / components**

None. Every artifact in this change is a prose contract, a command file, a spec delta, or documentation.

**Methods / functions**

None. No code is added, changed, or removed.

**Models / data**

None. The entry model's ten fields, the five-carrier mapping, the sentinel-fenced metadata block, the
status option table, and the transition table are all unchanged. No board item, custom field, or stored
value is written, migrated, or deleted by this change.
