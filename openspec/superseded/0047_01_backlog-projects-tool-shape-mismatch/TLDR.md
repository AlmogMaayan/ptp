# TLDR — 0047_01_backlog-projects-tool-shape-mismatch

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** ptp's backlog contract demands eight Projects tools that no GitHub MCP server
actually has, so `/ptp:backlog` fails at `found: 0` — this rewrites the contract onto the three
consolidated carrier tools live servers really expose (`projects_list`, `projects_get`, `projects_write`),
keeping all eight verb names verbatim as `method` arguments.

## What changes

- **The required set becomes 3 carrier tools + 8 required methods** instead of 8 tools. The eight verb
  spellings survive **verbatim**, in the same order — they are re-addressed, not discarded.
- **Every board call is a carrier tool plus a `method` argument.** No consumer may name a bare verb as a
  tool. This binds documentation too.
- **The preflight probes 3 names instead of 8**, with the anti-truncation floor and retry rules restated
  at the new count.
- **It verifies each method off the carrier schema's `method` enum** rather than assuming the methods
  exist — which is what stops this same class of bug recurring one level down.
- **The read/write gate is preserved:** read tier → `projects_list` + `projects_get`, write tier →
  `projects_write`. All three verdicts stay reachable.
- **`archiveReachable` now derives off `projects_list`**, and gains two guards so a *generic* filter/query
  parameter is not mistaken for an include-archived affordance. That guard matters: getting it wrong makes
  the backlog runner execute the wrong epic.
- **The record gains one field, `carriers`**, so "the carrier is missing" and "the carrier is there but
  lacks the method" stop looking identical — they need different repairs.
- **The STOP message keeps exactly seven labels**, but `found:` now reports both counts
  (`0 of 8 methods, across 3 of 3 carrier tools`), and the repair table gains a server-version-mismatch
  row.
- **The falsified "Honest caveat" is deleted** and replaced with the live evidence that corroborates the
  new shape.
- Propagated to `README.md` and one sentence in `skills/ptp-backlog/SKILL.md`.

**Not in this slice:** the configuration gate (`0047_02`), what the read returns (`0047_03`), the write
path's argument fit (`0047_04`), and any MCP server reconfiguration — which the evidence rules out as a
remedy anyway.

## Surface area

**Files**
- `skills/ptp-github-projects-mcp/SKILL.md` — modified — the contract at fault; required set, dispatch
  rule, preflight, presence, archive reachability, record, and STOP message.
- `README.md` — modified — the user-facing "Eight required Projects tools" paragraph and the verdict line.
- `skills/ptp-backlog/SKILL.md` — modified — one sentence naming a bare verb as if it were a tool.
- `openspec/changes/0047_01_backlog-projects-tool-shape-mismatch/specs/github-projects-mcp/spec.md` —
  added — spec delta: 1 added requirement, 5 modified.
- `openspec/changes/0047_01_backlog-projects-tool-shape-mismatch/{brainstorm,proposal,design,tasks,effort,TLDR}.md`
  — added — the planning artifacts alongside the pre-existing `analysis.md`.

**Classes / components**
None.

**Methods / functions**
None. The contract's `PREFLIGHT` is prose pseudocode in a Markdown skill, not shipped code — this
repository has no test framework and this change adds no JavaScript.

**Models / data**
- One in-memory, never-persisted preflight record, growing from seven fields to eight:
  `{ serverName, namespace, verdict, present[], missing[], carriers{}, cause, archiveReachable }`.
  `present`/`missing` now name required **methods**; `carriers` is new.
- No stored file, board schema, config key, or `ptp-backlog-version:` marker is added, migrated, or
  invalidated. No board data is read or written.
