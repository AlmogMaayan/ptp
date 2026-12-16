# Proposal — 0011_01_review-brainstorm-command

## Why

The ptp flow gates the **plan artifacts** (`/ptp:review-plan` audits
`proposal.md`/`design.md`/`tasks.md`/spec deltas after `/ptp:plan`, before `/ptp:apply`), but
nothing gates the **brainstorm** that `/ptp:plan` consumes as its source of truth. A thin or
hand-wavy `brainstorm.md` (one real option, no tradeoffs, no recommendation, undocumented
assumptions) silently yields thin OpenSpec artifacts, and the first place that surfaces is
`/ptp:review-plan` — after the plan is already written. This change adds the missing read-only
gate one step earlier, between `/ptp:brainstorm` (step 1) and `/ptp:plan` (step 2).

## What Changes

- Add a new skill `skills/ptp-review-brainstorm/SKILL.md` that owns the brainstorm-review
  methodology: locating the `brainstorm.md`, a brainstorm-specific rubric, Critical/High/Medium/Low
  classification, a PASS/WARN/FAIL verdict, and the report + next-step recommendation.
- Add a thin, read-only `/ptp:review-brainstorm` command (`commands/review-brainstorm.md`) that
  runs the outer abort-preconditions, then invokes the review work at `opus.high` via
  `ptp-run-at-model`, delegating the substance to the `ptp-review-brainstorm` skill.
- Register both in `README.md` (Step 1 — Brainstorm area, Quick-reference card, Skills table), and
  update the Step 4 — Review review-family blurb's read-only-reviewer count (`five` → `six`, both
  occurrences) since `/ptp:review-brainstorm` is a sixth read-only, no-branch-guard reviewer the
  blurb describes.
- Bump the plugin version `0.1.21 → 0.1.22` in BOTH `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json`.
- Add a new `review-brainstorm` capability spec delta
  (`specs/review-brainstorm/spec.md`).

## Context

This repository is the source of the `ptp` Claude Code plugin. Its commands are thin markdown
files under `commands/`; substantial methodology lives in `skills/<name>/SKILL.md`. The
established convention for a command-backed-by-a-skill is `commands/config.md` +
`skills/ptp-config/SKILL.md` (and `commands/version.md` + `skills/ptp-version/SKILL.md`): the
command holds frontmatter + a short `## Steps` (invoke the skill, then STOP) + `## Hard rules`,
and the skill holds the full methodology. This change follows that split exactly.

The model for the *behavior* is `commands/review-plan.md` — a read-only artifact-quality gate
that runs no branch guard, wraps its audit work in an `opus.high` subagent via the
`ptp-run-at-model` skill, classifies findings Critical/High/Medium/Low, assigns PASS/WARN/FAIL,
and reports without editing anything or triggering any other command. `/ptp:review-brainstorm`
is the analogous gate one step earlier, retargeted to audit the brainstorm itself.

A brainstorm lives in one of two locations: the change-scoped
`openspec/changes/<change-id>/brainstorm.md` (written by `/ptp:brainstorm`, resolved via the
`ptp-change-selector` skill) or a general `openspec/brainstorms/*-brainstorm.md` (written by
`/ptp:brainstorm-only`). The command must handle both, mirroring `/ptp:plan`'s Preconditions
ordering (prefer the change-scoped file; else the general one).

The repo models each command/skill feature as its own OpenSpec capability (`config`,
`run-at-model`, `version-command`, …); the closest template is the archived
`0008_01_version-command-and-shared-skill` (a command + a shared skill). This change adds a new
`review-brainstorm` capability accordingly.

## Goals

- A user can run `/ptp:review-brainstorm <change-selector>` (or with no argument) and get a
  read-only quality audit of the relevant `brainstorm.md`, with findings classified
  Critical/High/Medium/Low and a PASS/WARN/FAIL verdict.
- The `ptp-review-brainstorm` skill is the single source of truth for the brainstorm-review
  rubric and protocol; the command is a thin wrapper that delegates to it.
- The review work runs at `opus.high` via `ptp-run-at-model`; the command runs no branch guard
  (read-only) but still wraps the audit work in the opus.high subagent and relays the result.
- The command is strictly read-only: it edits nothing, fixes nothing, and triggers no other ptp
  command. It recommends the next step (PASS → `/ptp:plan <change-id>`; WARN/FAIL → re-run
  `/ptp:brainstorm` to revise).
- README documents `/ptp:review-brainstorm` and the `ptp-review-brainstorm` skill.
- Both manifests read `0.1.22` after the bump.

## Non-goals

- No `openspec validate` step — a brainstorm precedes any proposal/spec, so there is nothing to
  validate. This is a deliberate difference from `/ptp:review-plan` and is stated explicitly in
  the skill so a reader does not think it was forgotten.
- Not modifying `/ptp:review-plan` or extracting a shared parameterized reviewer skill — that
  generalization is out of scope (see Alternatives considered, Option C).
- Not editing or fixing the brainstorm. The command reports; the user revises by re-running
  `/ptp:brainstorm` (the brainstorm-author step). This mirrors `/ptp:review-plan`'s
  "report, don't silently fix" rule.
- No new config keys, no git operations, no enforcement that blocks `/ptp:plan` — the gate is
  advisory, exactly like `/ptp:review-plan`.

## Alternatives considered

- **Option A — Thin command + dedicated skill, mirroring review-plan's flow but retargeted
  (CHOSEN).** Satisfies every explicit constraint (command + skill, thin wrapper, opus.high via
  `ptp-run-at-model`, read-only, brainstorm-specific rubric, no validate step) and matches the
  repo's strongest convention (`config`/`version` thin-command split). Lowest risk: purely
  additive, read-only.
- **Option B — Inline rubric in the command, no dedicated skill (review-plan's actual shape)
  (REJECTED).** The user explicitly wants a dedicated skill, and factoring the rubric into a
  skill is the better fit anyway (matches the thin-command convention, keeps the rubric in one
  referenceable place). review-plan's inline rubric is a historical artifact, not a pattern to
  imitate here.
- **Option C — Generalize into a shared `kind ∈ {brainstorm, plan}` reviewer skill consumed by
  both review-plan and review-brainstorm (REJECTED — YAGNI).** A brainstorm rubric and an
  artifact rubric audit genuinely different objects (pre-artifact options/tradeoffs vs.
  proposal/spec-delta consistency + `openspec validate`), so a shared switch would carry two
  largely disjoint rubric bodies — more coupling, not less. Refactoring review-plan is
  out-of-scope blast radius the user did not request. Extract later with evidence if a third
  reviewer appears.

## Design

**`skills/ptp-review-brainstorm/SKILL.md` (new — the substance).** Owns: (1) *Locate the
brainstorm* — prefer `openspec/changes/<change-id>/brainstorm.md`; else a general
`openspec/brainstorms/*-brainstorm.md`, mirroring `/ptp:plan`'s Preconditions ordering. (2) *The
rubric* — existence & non-placeholder; ≥2 real options with the four tradeoff axes (what it
changes / risk-blast-radius / effort / reversibility) plus interaction-with-existing-specs; a
clear recommendation with rationale; assumptions documented; scope/blast-radius addressed;
interaction with existing specs considered; a usable handoff to `/ptp:plan`. (3) *Classification*
— Critical/High/Medium/Low (vocabulary shared with `/ptp:review-plan`, retargeted). (4) *Verdict*
— PASS (no Critical/High) / WARN (High, no Critical) / FAIL (any Critical). (5) *Report + next
step* — single-change findings-then-verdict-then-next-step, all-changes summary table then
per-non-PASS detail; PASS → `/ptp:plan <change-id>`; WARN/FAIL → re-run `/ptp:brainstorm`. The
skill states the **no-`openspec validate`** difference explicitly. It is read-only: edits
nothing, runs no git, triggers no other command.

**`commands/review-brainstorm.md` (new, thin).** Frontmatter `description` + `argument-hint`
(change selector, optional; omit to review all active changes' brainstorms). Body: a short
read-only/no-branch-guard statement; the outer abort-preconditions (selector disambiguation that
must STOP and ask; per resolved change, brainstorm-file existence is checked inside the skill but
the empty-selector and STOP-and-ask disambiguation stay outer); then invoke `ptp-run-at-model`
with target `opus.high` and the work being "run the `ptp-review-brainstorm` skill over the
resolved scope"; then `## Hard rules` (read-only, no branch guard, triggers no other command, no
validate step). Mirrors `commands/review-plan.md`'s wrapping prose and `commands/config.md`'s
thin-delegation shape.

**`README.md`.** A `/ptp:review-brainstorm` entry near **Step 1 — Brainstorm** (the optional gate
after brainstorm, before plan), a Quick-reference-card line, and a `ptp-review-brainstorm` row in
the Skills table.

**Manifests.** `0.1.21 → 0.1.22` in both files, in lockstep.

## Risks & edge cases

- **No brainstorm file for a named change** → Critical "no brainstorm to review"; verdict FAIL;
  recommend `/ptp:brainstorm <change-id>` first. (Happy-path-absent edge.)
- **Brainstorm exists but is a placeholder/empty stub** → High; verdict WARN; recommend re-run
  `/ptp:brainstorm`.
- **Empty argument** → mirror review-plan: review every active change's `brainstorm.md`. A
  general `openspec/brainstorms/` file with no change folder is out of scope entirely (no change id
  to key on; the command is selector-only — `ptp-change-selector` takes change selectors, not file
  paths). A general file enters review **only** as the deterministic association fallback for a
  resolved change (see Design / the locate rule), never via a standalone file path.
- **Both a change-scoped and a general brainstorm exist** → the change-scoped file wins (it is the
  direct `/ptp:plan` source); the general one is ignored for that change.
- **Multi-change selector** → one `ptp-run-at-model` subagent handles the whole per-change pass,
  exactly as review-plan does.
- **Branch-guard confusion** → none: read-only command runs no branch guard, like the other
  read-only reviewers and `/ptp:status`.
- **Manifest drift** → a tasks.md step asserts both manifests read `0.1.22` after the bump and no
  `0.1.21` remains.
- **Mistaking review-brainstorm for review-plan** → the command/skill/README state the boundary:
  review-brainstorm audits the brainstorm before any artifacts exist (no validate); review-plan
  audits the artifacts after `/ptp:plan`.

## Impact

- Affected spec capability: new `review-brainstorm` capability (spec delta in this change's
  `specs/review-brainstorm/spec.md`).
- Backwards compatibility: N/A — pre-production; purely additive (new command + new skill). No
  existing command or skill changes behavior.
- Telemetry / docs / migration: README gains `/ptp:review-brainstorm` entries (Step 1 area,
  Quick-reference card, Skills table) and its Step 4 review-family read-only-reviewer count is bumped
  `five` → `six`; no telemetry; no migration. Command auto-discovery is unchanged (the plugin discovers `commands/*.md`; the
  `.claude-plugin` manifests do not enumerate commands, so only the version field changes there).

## Success criteria

- `/ptp:review-brainstorm` exists, is read-only, runs no branch guard, and delegates its review
  work to the `ptp-review-brainstorm` skill via `ptp-run-at-model` at `opus.high`.
- `skills/ptp-review-brainstorm/SKILL.md` locates the brainstorm (change-scoped preferred, general
  fallback), applies the brainstorm-specific rubric, classifies findings Critical/High/Medium/Low,
  assigns PASS/WARN/FAIL, reports findings + verdict + next step, and explicitly omits any
  `openspec validate` step.
- The command edits nothing, fixes nothing, and triggers no other ptp command; it recommends
  `/ptp:plan <change-id>` on PASS and re-running `/ptp:brainstorm` on WARN/FAIL.
- README documents `/ptp:review-brainstorm` and the `ptp-review-brainstorm` skill, and the Step 4
  review-family blurb's read-only-reviewer count reads `six` (no stale `five` remains).
- Both `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` read `0.1.22`.
- `npx -y openspec validate 0011_01_review-brainstorm-command --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0011_01_review-brainstorm-command\brainstorm.md`
- Behavior model: `commands/review-plan.md`
- Pattern reference (thin command + skill): `commands/config.md` + `skills/ptp-config/SKILL.md`;
  `commands/version.md` + `skills/ptp-version/SKILL.md`
