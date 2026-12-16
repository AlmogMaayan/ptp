# Proposal — 0030_02_prd-full-model-tag

## Why

`/ptp:brainstorm`, `/ptp:prd`, and (via sibling slice `0030_01`) `/ptp:brainstorm-full` accept an
optional `model:<model>.<effort>` override token, but `/ptp:prd-full` still hardcodes `opus.high` with
no override — the last `-full` command missing the tag. This slice extends the already-single-sourced
token to `/ptp:prd-full`.

## What Changes

- `commands/prd-full.md` gains a "Parse the `model:` override" precondition (outer session, before the
  epic-selector resolution and the branch guard) that **references** the `ptp-run-at-model` grammar
  section rather than restating it; its "## Model/effort posture" section now documents `opus.high` as
  the overridable **default** applied uniformly to every targeted epic; and it passes the **resolved
  target** (not a hardcoded `opus.high`) to the `ptp-prd-full` skill.
- `skills/ptp-prd-full/SKILL.md` gains a `target` Inputs row, notes it consumes the resolved target
  without re-parsing the token, and replaces every hardcoded `opus.high` in Phase A / Phase B's
  `ptp-run-at-model` invocations with "the resolved `target`" (reused for every epic in the multi-epic
  loop).
- `skills/ptp-run-at-model/SKILL.md`'s supporting-callers sentence appends `/ptp:prd-full` (and its
  skill), joining `/ptp:brainstorm`, `/ptp:prd`, and `/ptp:brainstorm-full`.
- `README.md` gains a version-history row and `.claude-plugin/plugin.json` +
  `.claude-plugin/marketplace.json` are version-bumped.

## Context

The `model:<model>.<effort>` override token — an opt-in, per-invocation override of a command's
hardcoded `opus.high` target with no persisted config — was introduced in `0028_01` (commit
`1c4a344`, released `0.1.38`) for `/ptp:brainstorm` and `/ptp:prd`. Its grammar, two-stage
detect-then-validate recognition, refusal contract, and strip-before-use ordering live in **exactly one
place**: `skills/ptp-run-at-model/SKILL.md` under "## Optional caller-side `model:` override token".
`commands/prd.md` is the reference parse-and-strip implementation for an **epic-selector** command — it
parses the token in the outer session ahead of its free-text classification, selector resolve/project
step, and branch-name derivation. `skills/ptp-prd/SKILL.md` is the reference for how a downstream skill
documents and consumes a pre-resolved `target` without re-parsing. Sibling slice `0030_01` applies the
identical treatment to `/ptp:brainstorm-full`.

`/ptp:prd-full` (`commands/prd-full.md` + `skills/ptp-prd-full/SKILL.md`) currently hardcodes `opus.high`
for both Phase A (author) and Phase B (review), with no override path. Its Preconditions run in the
outer session in order: (1) resolve `codex.mode` (the only guaranteed-abort), (2) resolve the epic
selector via the `ptp-prd` projection (nothing-to-do → exit without cutting a branch), (3) branch guard.
Unlike `/ptp:brainstorm-full`, it may target multiple epics, running author→gate→review per epic in
sequence.

## Goals

- A user can run `/ptp:prd-full model:sonnet.medium <selector>` and every targeted epic's Phase A
  (author) and Phase B (review) run at `sonnet.medium` instead of `opus.high`.
- An absent token leaves behavior byte-identical to today (`opus.high` default).
- An invalid or duplicate `model:` token STOPs in the outer session — reporting the offending
  candidate(s) and the two valid enums — **before** the epic selector is resolved, **before** any
  branch-name is derived or branch is cut, and **before** any subagent is spawned.
- The one resolved target applies uniformly to every epic in a multi-epic selector.
- No new grammar/validation/refusal documentation is added anywhere — `commands/prd-full.md` and
  `skills/ptp-prd-full/SKILL.md` only reference `ptp-run-at-model`'s existing section.

## Non-goals

- Does **not** touch `/ptp:brainstorm-full` (`commands/brainstorm-full.md`,
  `skills/ptp-brainstorm-full/SKILL.md`) — that is sibling slice `0030_01`.
- Does **not** re-document the token grammar, validation, or refusal contract — those stay single-
  sourced in `ptp-run-at-model`.
- Does **not** add a per-epic override (a different target per epic) — one resolved target applies to
  the whole invocation, matching `/ptp:prd`.
- Does **not** add any persisted config key for a default target — the token stays per-invocation.
- Does **not** change Phase A / Phase B / prd-gate / multi-epic-loop behavior other than the executing
  model/effort target.

## Alternatives considered

- **Parse inside the `ptp-prd-full` skill instead of the command's outer session.** Rejected:
  `ptp-run-at-model`'s "Strip-before-use ordering" requires the parse to run in the outer session
  **before** the command's branch-name derivation and branch guard. `commands/prd-full.md` resolves the
  epic selector (which drives the branch name) and runs the branch guard before invoking the skill, so
  parsing inside the skill would let an invalid token fire after a branch was cut. `commands/prd.md`
  parses in the outer session for this reason.
- **Per-epic override (a different target per epic).** Rejected: `/ptp:prd`'s established contract is
  one resolved target applied uniformly to every epic; there is no selector syntax for a per-epic
  target, and it contradicts the single-target design.

## Design

**`commands/prd-full.md`.** In "## Preconditions (outer session, abort-guaranteeing — checked first, in
order)", insert the `model:` parse as the new **precondition 2**, after the `codex.mode`
guaranteed-abort (precondition 1) and before the epic-selector resolution (now precondition 3) and the
branch guard (now precondition 4). The step mirrors `commands/prd.md`'s parse-and-strip block and its
ordering relative to selector classification / resolution / branch-name derivation:

- **Absent** → target = `opus.high`; proceed with `$ARGUMENTS` as given.
- **Exactly one valid candidate** → strip it from `$ARGUMENTS` before the selector resolve/project step;
  target = the resolved `<model>.<effort>` literal, applied uniformly to every targeted epic.
- **Invalid** (bad model, bad effort, wrong shape, or more than one candidate) → **STOP in the outer
  session**, before the epic-selector resolution, before branch-name derivation and the branch guard,
  before any subagent spawn, reporting the offending candidate(s) and the two valid enums
  (`sonnet|opus|haiku|fable`, `low|medium|high|xhigh`).

The step references `ptp-run-at-model`'s "Optional caller-side `model:` override token" section for the
grammar/validation and does **not** restate it. "## Model/effort posture" is updated to describe
`opus.high` as the overridable default applied uniformly to every targeted epic. "## What this command
does" passes the resolved target (default `opus.high` or the valid override) to the `ptp-prd-full`
skill, which applies it to both phases for every epic.

**`skills/ptp-prd-full/SKILL.md`.** Add a `target` row to the "## Inputs" table:
*"A `<model>.<effort>` literal — `opus.high` by default, or the caller's resolved `model:` override;
resolved once by `commands/prd-full.md`'s outer session, reused for every epic."* Replace the standalone
line "There is no effort/model input. Both phases run at `opus.high` via `ptp-run-at-model`." with a
statement that both phases run at the resolved `target` (default `opus.high`) and that the skill
consumes the already-resolved target and does **not** re-parse a `model:` token (mirroring
`skills/ptp-prd/SKILL.md`). In "## Phase A — author" and "## Phase B — review", replace each
`ptp-run-at-model` "at `opus.high`" with "at the resolved `target`"; in the "## Multi-epic selector" and
"## Hard rules" sections, ensure any target mention reflects the one resolved target reused per epic.

**`skills/ptp-run-at-model/SKILL.md`.** In "## Optional caller-side `model:` override token", append
`/ptp:prd-full` (and its skill `skills/ptp-prd-full`) to the supporting-callers sentence — which, after
`0030_01`, lists `/ptp:brainstorm`, `/ptp:prd`, and `/ptp:brainstorm-full`. If `0030_01` has not landed
at apply time, add both `/ptp:brainstorm-full` and `/ptp:prd-full` so the enumeration is complete.

**Version + README.** Add a `## Version history` row to `README.md` following the `0.1.38` entry's
pattern, tagged `(0030_02)`, and bump `.claude-plugin/plugin.json` + `.claude-plugin/marketplace.json`.
Resolve the exact next version at apply time relative to then-current HEAD (e.g. `0.2.1` → `0.2.2` if
`0030_01` landed first).

## Risks & edge cases

- **Precondition ordering.** The parse must precede the epic-selector resolution and the branch guard;
  getting this wrong would let an invalid token cut a throwaway branch or feed a stripped token into the
  selector/branch-name derivation. Mitigated by mirroring `commands/prd.md` and inserting the step as
  precondition 2 (after only the `codex.mode` guaranteed-abort).
- **Multi-epic uniformity.** The single resolved target must be reused for every epic's
  author→gate→review cycle; a bug could apply it to only the first epic. Mitigated by documenting "one
  resolved target reused for every epic" in both the command and the skill.
- **Restating the grammar.** Mitigated by the reference-only discipline: both files link to
  `ptp-run-at-model`'s section.
- **Shared-file coordination with `0030_01`.** Both slices edit the same supporting-callers sentence in
  `ptp-run-at-model`. This slice appends `/ptp:prd-full` to the enumeration `0030_01` started; applied in
  story order there is no conflict, and if `0030_01` has not landed this slice completes the enumeration
  itself.
- **Version-number drift.** The concrete number resolves at apply time; each slice bumps from then-
  current HEAD, so numbers increment monotonically regardless of apply order.
- **`main=codex` interaction.** Unchanged and already covered by `ptp-run-at-model` ("Interaction with
  `main=codex`"): the override only selects among Claude Agent-tool models and is inert when
  `main=codex`. No edit needed here.

## Impact

- **Affected spec capability:** `run-at-model` (`openspec/specs/run-at-model/spec.md`) — extended via a
  spec delta, mirroring `0028_01` (`/ptp:brainstorm`) and `0030_01` (`/ptp:brainstorm-full`).
- **Backwards compatibility:** N/A — pre-production plugin. Absent-token behavior is byte-identical to
  today.
- **Docs:** `README.md` version-history row added; version bumped in `plugin.json` + `marketplace.json`.
- **No migration / telemetry implications.**

## Success criteria

- `/ptp:prd-full model:sonnet.medium <selector>` runs every targeted epic's author + review phases at
  `sonnet.medium` (verifiable by reading the command + skill: the resolved target flows to both
  `ptp-run-at-model` invocations for every epic).
- `/ptp:prd-full <selector>` with no token runs both phases at `opus.high` (unchanged).
- `/ptp:prd-full model:opus <selector>` (malformed — missing effort) STOPs in the outer session before
  the epic selector is resolved / a branch is cut, reporting the offending token and valid enums.
- `commands/prd-full.md` and `skills/ptp-prd-full/SKILL.md` reference — never restate —
  `ptp-run-at-model`'s override section.
- `skills/ptp-run-at-model/SKILL.md`'s supporting-callers sentence lists `/ptp:prd-full` (alongside
  `/ptp:brainstorm`, `/ptp:prd`, and `/ptp:brainstorm-full`).
- `README.md` has a new version row tagged `(0030_02)`; `plugin.json` + `marketplace.json` versions match
  and are bumped.
- `npx -y openspec validate 0030_02_prd-full-model-tag --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0030_02_prd-full-model-tag\brainstorm.md`
- Part of splitting "also prd-full and brainstorm-full should support the model tag" into slices
  `0030_01` (brainstorm-full) and `0030_02` (prd-full). This slice **depends on `0030_01`** for the
  shared `ptp-run-at-model` supporting-callers sentence (it appends `/ptp:prd-full` to the enumeration
  `0030_01` started) and for version-bump ordering. Reference precedent: `0028_01` (the original
  `/ptp:brainstorm` + `/ptp:prd` override) and `0030_01` (the structurally-analogous sibling).
