# Tasks — 0030_01_brainstorm-full-model-tag

## 1. commands/brainstorm-full.md — outer-session parse-and-strip

- [x] 1.1 In "## Inputs", note that `$ARGUMENTS` may carry an optional anywhere-in-text
  `model:<sonnet|opus|haiku|fable>.<low|medium|high|xhigh>` override token (e.g. `model:fable.high`)
  that overrides the `opus.high` default for this invocation only — mirroring `commands/brainstorm.md`'s
  Inputs note. Reference "Parse the `model:` override" below; do NOT restate the grammar.
- [x] 1.2 In "## Preconditions (outer session, abort-guaranteeing — checked first, in order)", insert a
  new precondition **2 — "Parse the `model:` override"** (renumbering the current 2/3 to 3/4). It scans
  raw `$ARGUMENTS` per the "Optional caller-side `model:` override token" section of `ptp-run-at-model`
  (reference it; do NOT restate grammar/validation) with three outcomes: **Absent** → target =
  `opus.high`, `$ARGUMENTS` unchanged; **Exactly one valid candidate** → strip it from `$ARGUMENTS`
  before precondition 3 (change-id allocation), target = the resolved `<model>.<effort>` literal;
  **Invalid** (bad model, bad effort, wrong shape, or more than one candidate) → **STOP in the outer
  session**, before change-id allocation, before the branch guard, before any subagent spawn, reporting
  the offending candidate(s) and the two valid enums (`sonnet|opus|haiku|fable`, `low|medium|high|xhigh`).
- [x] 1.3 Add a one-line ordering note that the token parse runs before change-id allocation and the
  branch guard (so a stripped token never contaminates the derived `<desc>` and an invalid token aborts
  before any branch is cut), while the `codex.mode` guaranteed-abort stays precondition 1. Keep it tight —
  reference `ptp-run-at-model`'s "Strip-before-use ordering", do not restate it.
- [x] 1.4 In "## What this command does", change the delegation to pass the **resolved target**
  (`opus.high` by default, or the valid override) to the `ptp-brainstorm-full` skill, and state both
  Phase A and Phase B run at that resolved target. Update the Phase A / Phase B bullets that currently
  say "invokes `ptp-run-at-model` at `opus.high`" to "at the resolved target (`opus.high` by default)".
- [x] 1.5 In "## Model/effort posture", rewrite so `opus.high` is the **default** target, overridable
  for a single invocation via the `model:` token (reference `ptp-run-at-model`), while keeping the
  existing "no effort gate / no `full-effort` variant / no `effort.md`" statements and the
  below-`opus.high` session reminder.

## 2. skills/ptp-brainstorm-full/SKILL.md — consume the resolved target

- [x] 2.1 Add a `target` row to the "## Inputs" table: *"A `<model>.<effort>` literal — `opus.high` by
  default, or the caller's resolved `model:` override | Resolved once by `commands/brainstorm-full.md`'s
  outer session"* — mirroring `skills/ptp-prd/SKILL.md`'s `target` row.
- [x] 2.2 Replace the line "There is no effort/model input. Both phases run at `opus.high` via
  `ptp-run-at-model`." with a statement that both phases run at the resolved `target` (default
  `opus.high`), and add a note that this skill consumes the already-resolved target and does **not**
  re-parse a `model:` token (the command's outer session parsed and stripped it) — mirroring the
  corresponding note in `skills/ptp-prd/SKILL.md`.
- [x] 2.3 In "## Phase A — brainstorm", replace "Invoke `ptp-run-at-model` at `opus.high`" with "at the
  resolved `target`".
- [x] 2.4 In "## Phase B — review", replace "invoke `ptp-run-at-model` at `opus.high`" with "at the
  resolved `target`".
- [x] 2.5 Scan the whole skill for any other hardcoded `opus.high` in a `ptp-run-at-model` context — in
  particular the skill's frontmatter `description`, which asserts "ptp-run-at-model at `opus.high`" twice
  (Phase A and Phase B) — and update mentions of the target to "the resolved target" where they assert
  the running model, leaving unrelated prose intact (e.g. the "## Hard rules" line "One `ptp-run-at-model`
  call per phase" asserts a call count, not a model, so it stays as-is).

## 3. skills/ptp-run-at-model/SKILL.md — extend supporting-callers sentence

- [x] 3.1 In "## Optional caller-side `model:` override token", update the sentence "As of this writing,
  `/ptp:brainstorm` and `/ptp:prd` support this token (see …); no other caller of this skill is
  affected." to also list `/ptp:brainstorm-full` (and its skill `skills/ptp-brainstorm-full`) as a
  supporting caller. Do NOT add `/ptp:prd-full` (that is sibling slice `0030_02`).

## 4. Version bump + README

- [x] 4.1 Bump the version in `.claude-plugin/plugin.json` (current `0.2.0` → `0.2.1`; if HEAD has moved
  past `0.2.0` at apply time, bump the then-current version by one patch instead).
- [x] 4.2 Bump the version in `.claude-plugin/marketplace.json` to the **same** value as `plugin.json`.
- [x] 4.3 Add a new top row to `README.md`'s "## Version history" table, following the `0.1.38` entry's
  pattern: describe `/ptp:brainstorm-full` accepting the `model:` override token (both phases run at the
  resolved target; documented once in `ptp-run-at-model`; the command owns the outer-session
  parse-and-strip ahead of change-id allocation and the branch guard; `ptp-brainstorm-full` consumes the
  resolved target without re-parsing). Tag it `(0030_01)`.
- [x] 4.4 Backfill the missing `0.2.0` row: commit `5eaa826` ("rename full-run to full-apply for
  consistency with apply naming") bumped `.claude-plugin/plugin.json`/`marketplace.json` to `0.2.0` but
  never added a corresponding row to `README.md`'s "## Version history" table. Add that row now,
  immediately below the new row from 4.3 (so the table still reads newest-first): describe the
  `/ptp:full-run` → `/ptp:full-apply` rename (command, and the underlying `ptp-full-run` skill/workflow →
  `ptp-full-apply`) aligning the "full" orchestrator name with the prior run→apply rename, per that
  commit's message and its file list (`commands/{full-run.md => full-apply.md}`,
  `skills/{ptp-full-run => ptp-full-apply}/SKILL.md`, plus updates to `agents/ptp-apply.md`,
  `agents/ptp-review.md`, `commands/apply.md`, `commands/full-plan.md`, `commands/full.md`,
  `skills/ptp-archive-and-deploy/SKILL.md`, `skills/ptp-branch-guard/SKILL.md`,
  `skills/ptp-change-selector/SKILL.md`, `skills/ptp-codex-mode/SKILL.md`, `skills/ptp-full/SKILL.md`).

## 5. Verification

- [x] 5.1 Run `npx -y openspec validate 0030_01_brainstorm-full-model-tag --strict` and fix any errors
  without changing the agreed direction.
- [x] 5.2 Read-through against `proposal.md`'s Success criteria: (a) the `model:` parse precedes
  change-id allocation + the branch guard; (b) no token grammar is restated in `brainstorm-full.md` or
  `ptp-brainstorm-full/SKILL.md` — both only reference `ptp-run-at-model`; (c) both phases receive the
  resolved target; (d) `ptp-run-at-model`'s supporting-callers sentence lists `/ptp:brainstorm-full` but
  not `/ptp:prd-full`; (e) `plugin.json` and `marketplace.json` versions are equal and bumped, a README
  version row exists tagged `(0030_01)`, and the backfilled `0.2.0` row from 4.4 is also present.
