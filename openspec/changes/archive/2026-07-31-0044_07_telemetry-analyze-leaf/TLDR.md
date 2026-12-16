# TLDR — 0044_07_telemetry-analyze-leaf

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Move the `analyze` contract out of the 3,459-line `ptp-telemetry` monolith into
its own skill and its own command, changing no engine behaviour and no rendered figure.

## What changes

- New skill `skills/ptp-telemetry-analyze/SKILL.md` holds the current §23 in full, keeping its
  `§23.1`–`§23.10` numbering so the 34 `§23.x` comments in the engine script stay valid.
- New command `/ptp:telemetry-analyze` — a direct front door onto the same subcommand. `/ptp:telemetry
  analyze` still works; the router still has **seven** subcommands, not eight.
- The monolith keeps a numbered §23 **forwarding stub** that restates nothing, and its seven `analyze`
  hard-rule bullets move to the new skill (leaving them behind would duplicate the wrapper set across
  files).
- One declared citation convention: `§23.x` = the analyze skill, every other `§N` = the telemetry
  substrate. That is why the ~90 citations inside the moved text need no edit. The banned-subtraction,
  never-conflated-figures and mandatory-footer invariants it leans on are substrate and stay put, so
  those citations resolve with no hop.
- `scripts/ptp-telemetry-analyze.js` gets a new normative-contract pointer in its header comment and
  nothing else.
- Five `telemetry` spec deltas (1 added, 4 modified) — including the one whose scenario currently
  asserts the analyze section was added *additively with no renumbering*, which this change supersedes.

## Surface area

**Files**
- `skills/ptp-telemetry-analyze/SKILL.md` — added — the relocated `analyze` methodology and hard rules.
- `commands/telemetry-analyze.md` — added — direct `/ptp:telemetry-analyze` dispatch entry.
- `skills/ptp-telemetry/SKILL.md` — modified — §23 replaced by a forwarding stub; seven `analyze` hard
  rules replaced by one pointer bullet.
- `commands/telemetry.md` — modified — the `analyze` arm now invokes `ptp-telemetry-analyze`.
- `scripts/ptp-telemetry-analyze.js` — modified — header comment only; no logic change.
- `openspec/changes/0044_07_telemetry-analyze-leaf/specs/telemetry/spec.md` — added — the deltas.

**Classes / components**
None.

**Methods / functions**
None.

**Models / data**
None — no store record, column, figure, or footer item changes.
