# TLDR — 0057_02_compact-artifact-contract-and-schema

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Define, in one shipped document plus a forked OpenSpec schema and a standalone
reporting-only linter, which planning artifact owns which fact — without changing what any command
writes or reads yet.

## What changes

- New `skills/ptp-artifact-contract/SKILL.md`: the single normative, versioned owner-of-facts document
  — nine-artifact ownership table with soft word budgets, no-TLDR, one-line `effort.md`, conditional
  `design.md`, and the current-state-only policy with the obsolete-plus-correction defect rule.
- New `schemas/ptp-compact/`: a tracked fork of OpenSpec's `spec-driven` schema with compact
  instructions, installed at `openspec/schemas/ptp-compact/` but left dormant.
- New `scripts/ptp-compact-lint.js`: a deterministic, reporting-only compactness linter with nine fixed
  finding codes, gated on the contract version and wired into nothing.
- New spec capabilities `compact-artifact-contract` and `compactness-linter`. No existing command,
  skill, workflow, agent, or spec capability is touched.

## Surface area

**Files**
- `skills/ptp-artifact-contract/SKILL.md` — added — the normative contract.
- `schemas/ptp-compact/schema.yaml` — added — forked OpenSpec schema, artifact graph unchanged.
- `schemas/ptp-compact/templates/{proposal,spec,design,tasks}.md` — added — compact templates keeping
  OpenSpec's required headings, delta grammar, and checkbox syntax.
- `openspec/schemas/ptp-compact/**` — added (gitignored) — the installed copy OpenSpec resolves.
- `scripts/ptp-compact-lint.js` — added — the contract's one executable copy.
- `openspec/changes/0057_02_.../specs/{compact-artifact-contract,compactness-linter}/spec.md` — added —
  spec deltas.

**Classes / components**
- None (no classes; the linter is a flat CommonJS script).

**Methods / functions**
- `scripts/ptp-compact-lint.js` — added — argument parsing, contract gate, nine check functions, word
  counting with the budget-exception marker, and text/JSON emitters.

**Models / data**
- Finding record `{ code, severity, artifact, line, message }` with a fixed nine-code vocabulary —
  added.
- Contract version = (OpenSpec schema name, schema `version` integer), recorded per change in
  `.openspec.yaml` — added.
