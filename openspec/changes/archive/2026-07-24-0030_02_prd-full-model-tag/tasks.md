# Tasks — 0030_02_prd-full-model-tag

## 1. commands/prd-full.md — outer-session parse-and-strip (epic-selector shape)

- [x] 1.1 In "## Inputs", note that `$ARGUMENTS` may carry an optional anywhere-in-text
  `model:<sonnet|opus|haiku|fable>.<low|medium|high|xhigh>` override token (e.g. `model:sonnet.medium`)
  that overrides the `opus.high` default for this invocation only and applies uniformly to every
  targeted epic — mirroring `commands/prd.md`'s Inputs note. Reference "Parse the `model:` override"
  below; do NOT restate the grammar.
- [x] 1.2 In "## Preconditions (outer session, abort-guaranteeing — checked first, in order)", insert a
  new precondition **2 — "Parse the `model:` override"** (renumbering the current 2/3 to 3/4). It scans
  raw `$ARGUMENTS` per the "Optional caller-side `model:` override token" section of `ptp-run-at-model`
  (reference it; do NOT restate grammar/validation), mirroring `commands/prd.md`'s block. Outcomes:
  **Absent** → target = `opus.high`, `$ARGUMENTS` unchanged; **Exactly one valid candidate** → strip it
  from `$ARGUMENTS` before precondition 3 (the epic-selector resolve/project step), target = the
  resolved `<model>.<effort>` literal applied uniformly to every targeted epic; **Invalid** (bad model,
  bad effort, wrong shape, or more than one candidate) → **STOP in the outer session**, before the
  epic-selector resolution, before branch-name derivation and the branch guard, before any subagent
  spawn, reporting the offending candidate(s) and the two valid enums (`sonnet|opus|haiku|fable`,
  `low|medium|high|xhigh`).
- [x] 1.3 Add a one-line ordering note that the token parse runs before the epic-selector resolve/project
  step and the branch guard (so a stripped token never contaminates the selector/branch-name derivation
  and an invalid token aborts before any branch is cut), while the `codex.mode` guaranteed-abort stays
  precondition 1. Reference `ptp-run-at-model`'s "Strip-before-use ordering"; do not restate it.
- [x] 1.4 In "## What this command does", change the delegation to pass the **resolved target**
  (`opus.high` by default, or the valid override) to the `ptp-prd-full` skill, and state both Phase A and
  Phase B run at that resolved target for every epic in a multi-epic selector. Update the Phase A /
  Phase B bullets that currently say "invokes `ptp-run-at-model` at `opus.high`" to "at the resolved
  target (`opus.high` by default)".
- [x] 1.5 In "## Model/effort posture", rewrite so `opus.high` is the **default** target, overridable
  for a single invocation via the `model:` token (reference `ptp-run-at-model`) and applied uniformly to
  every targeted epic, while keeping the existing "no effort gate / no `full-effort` variant / no
  `effort.md`" statements and the below-`opus.high` session reminder.

## 2. skills/ptp-prd-full/SKILL.md — consume the resolved target

- [x] 2.1 Add a `target` row to the "## Inputs" table: *"A `<model>.<effort>` literal — `opus.high` by
  default, or the caller's resolved `model:` override | Resolved once by `commands/prd-full.md`'s outer
  session, reused for every epic"* — mirroring `skills/ptp-prd/SKILL.md`'s `target` row.
- [x] 2.2 Replace the line "There is no effort/model input. Both phases run at `opus.high` via
  `ptp-run-at-model`." with a statement that both phases run at the resolved `target` (default
  `opus.high`), and add a note that this skill consumes the already-resolved target and does **not**
  re-parse a `model:` token (the command's outer session parsed and stripped it) — mirroring the
  corresponding note in `skills/ptp-prd/SKILL.md`.
- [x] 2.3 In "## Phase A — author", replace "Invoke `ptp-run-at-model` at `opus.high`" with "at the
  resolved `target`".
- [x] 2.4 In "## Phase B — review", replace "invoke `ptp-run-at-model` at `opus.high`" with "at the
  resolved `target`".
- [x] 2.5 Scan the whole skill for any other hardcoded `opus.high` in a `ptp-run-at-model` context and
  update mentions of the running target to "the resolved target" (default `opus.high`, reused per epic
  in the multi-epic loop), leaving unrelated prose intact. Beyond the Inputs-area line (2.2), Phase A
  (2.3), and Phase B (2.4), the only remaining `opus.high` mentions in a `ptp-run-at-model` context are
  the **two in the frontmatter `description`** ("ptp-run-at-model at opus.high → ptp-prd" and
  "ptp-run-at-model at opus.high → ptp-review-prd-full skill") — update those to reflect the resolved
  target (default `opus.high`). The "## Precondition", "## Multi-epic selector", and "## Hard rules"
  sections contain **no** `opus.high` in a running-target context — leave their prose intact.

## 3. skills/ptp-run-at-model/SKILL.md — extend supporting-callers sentence

- [x] 3.1 In "## Optional caller-side `model:` override token", update the supporting-callers sentence to
  also list `/ptp:prd-full` (and its skill `skills/ptp-prd-full`). After sibling slice `0030_01`, the
  sentence lists `/ptp:brainstorm`, `/ptp:prd`, and `/ptp:brainstorm-full`; **append** `/ptp:prd-full`
  so the final enumeration is `/ptp:brainstorm`, `/ptp:prd`, `/ptp:brainstorm-full`, and `/ptp:prd-full`
  (and their skills). If `0030_01` has NOT landed at apply time, add both `/ptp:brainstorm-full` and
  `/ptp:prd-full` as needed so the enumeration is complete and accurate.

## 4. Version bump + README

- [x] 4.1 Bump the version in `.claude-plugin/plugin.json` by one patch from the then-current HEAD value
  (if `0030_01` landed `0.2.1`, bump `0.2.1` → `0.2.2`; if applied before `0030_01`, bump the
  then-current value by one patch).
- [x] 4.2 Bump the version in `.claude-plugin/marketplace.json` to the **same** value as `plugin.json`.
- [x] 4.3 Add a new top row to `README.md`'s "## Version history" table, following the `0.1.38` entry's
  pattern: describe `/ptp:prd-full` accepting the `model:` override token (one resolved target applied
  uniformly to every targeted epic across both phases; documented once in `ptp-run-at-model`; the command
  owns the outer-session parse-and-strip ahead of the epic-selector resolution and the branch guard;
  `ptp-prd-full` consumes the resolved target without re-parsing). Tag it `(0030_02)`.

## 5. Verification

- [x] 5.1 Run `npx -y openspec validate 0030_02_prd-full-model-tag --strict` and fix any errors without
  changing the agreed direction.
- [x] 5.2 Read-through against `proposal.md`'s Success criteria: (a) the `model:` parse precedes the
  epic-selector resolution + the branch guard; (b) no token grammar is restated in `prd-full.md` or
  `ptp-prd-full/SKILL.md` — both only reference `ptp-run-at-model`; (c) both phases receive the resolved
  target for every epic; (d) `ptp-run-at-model`'s supporting-callers sentence lists `/ptp:prd-full`
  (final enumeration also includes `/ptp:brainstorm`, `/ptp:prd`, `/ptp:brainstorm-full`); (e)
  `plugin.json` and `marketplace.json` versions are equal and bumped, and a README version row exists
  tagged `(0030_02)`.
