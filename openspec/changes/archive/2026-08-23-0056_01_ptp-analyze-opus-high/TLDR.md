# TLDR — 0056_01_ptp-analyze-opus-high

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** `/ptp:analyze` — the last write-capable ptp command still running inline at the
session's model — gets routed through `ptp-run-at-model` at `opus.high`, so root-cause analyses are
deterministic instead of depending on whatever dial the user happens to be on.

## What changes

- The branch guard stays in the outer session and becomes `/ptp:analyze`'s **only** outer precondition;
  everything after it is handed to one foreground `opus.high` main run.
- Investigation, change-folder resolution-or-allocation, and the analysis-doc write all move **inside**
  that run, which receives the raw subject text.
- The command relays `completed` / `refused` / `needs-human-action` verbatim — an inconclusive
  "Needs more info" analysis stays a *completed* run, not a refusal.
- `skills/ptp-analyze/SKILL.md` gains one sentence: its own guard check is a no-op on that path and must
  not launch `ptp-branch-prep`.
- `analyze` joins the `opus.high` row of `ptp-run-at-model`'s command table, and the matching row of
  that file's *Spawn-site audit* table (a closed "named in full" list that a new `opus.high` site would
  otherwise falsify).
- Deliberately unchanged: the investigation methodology, the doc schema, the filename and collision
  rules, the hard rules, and the STOP-and-recommend contract.
- Deliberately out of scope: a `model:` override token for analyze, and the pre-existing `analysis.md`
  filename drift in `openspec/specs/analyze/spec.md`.

## Surface area

**Files**
- `commands/analyze.md` — modified — the `## Steps` section is replaced with the `ptp-run-at-model`
  hand-off idiom; everything else, including `## Branch safety` and `## Hard rules`, is untouched.
- `skills/ptp-analyze/SKILL.md` — modified — one sentence appended to `## Branch safety` recording the
  no-op.
- `skills/ptp-run-at-model/SKILL.md` — modified — `analyze` added to the `opus.high` row of the
  representative command table and to the `opus.high` row of the *Spawn-site audit* table (two lines,
  nothing else).
- `openspec/changes/0056_01_ptp-analyze-opus-high/**` — added — the change artifacts (brainstorm,
  proposal, design, tasks, spec delta, effort, this file).

**Classes / components** — None.

**Methods / functions** — None.

**Models / data** — None. No config key, no persisted artifact shape, no schema. The analysis doc's
path, filename, and structure are unchanged; one free consequence is that `/ptp:analyze` now falls
inside `ptp-run-at-model`'s telemetry run-ledger bracket when `telemetry.mode` is `on`.
