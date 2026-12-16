# Proposal — 0030_01_brainstorm-full-model-tag

## Why

`/ptp:brainstorm` and `/ptp:prd` accept an optional `model:<model>.<effort>` override token, but
`/ptp:brainstorm-full` still hardcodes `opus.high` with no override — an inconsistency a user hits the
moment they try `/ptp:brainstorm-full model:fable.high …`. This slice extends the already-single-sourced
token to `/ptp:brainstorm-full`.

## What Changes

- `commands/brainstorm-full.md` gains a "Parse the `model:` override" precondition (outer session,
  before change-id allocation and the branch guard) that **references** the `ptp-run-at-model` grammar
  section rather than restating it; its "## Model/effort posture" section now documents `opus.high` as
  the overridable **default**; and it passes the **resolved target** (not a hardcoded `opus.high`) to
  the `ptp-brainstorm-full` skill.
- `skills/ptp-brainstorm-full/SKILL.md` gains a `target` Inputs row, notes it consumes the resolved
  target without re-parsing the token, and replaces every hardcoded `opus.high` in Phase A / Phase B's
  `ptp-run-at-model` invocations with "the resolved `target`".
- `skills/ptp-run-at-model/SKILL.md`'s supporting-callers sentence adds `/ptp:brainstorm-full` (and its
  skill).
- `README.md` gains a version-history row and `.claude-plugin/plugin.json` +
  `.claude-plugin/marketplace.json` are version-bumped.

## Context

The `model:<model>.<effort>` override token — an opt-in, per-invocation override of a command's
hardcoded `opus.high` target with no persisted config — was introduced in `0028_01` (commit
`1c4a344`, released `0.1.38`) for `/ptp:brainstorm` and `/ptp:prd`. Its grammar, two-stage
detect-then-validate recognition, refusal contract, and strip-before-use ordering live in **exactly one
place**: `skills/ptp-run-at-model/SKILL.md` under "## Optional caller-side `model:` override token".
Supporting commands own only the parse-and-strip step for their own outer session and reference that
section. `commands/brainstorm.md` is the reference parse-and-strip implementation;
`skills/ptp-prd/SKILL.md` is the reference for how a downstream skill documents and consumes a
pre-resolved `target` without re-parsing.

`/ptp:brainstorm-full` (`commands/brainstorm-full.md` + `skills/ptp-brainstorm-full/SKILL.md`) currently
hardcodes `opus.high` for both Phase A (brainstorm) and Phase B (review) `ptp-run-at-model`
invocations, with no override path. Its Preconditions run in the outer session in order: (1) resolve
`codex.mode` (the only guaranteed-abort), (2) allocate the change id, (3) branch guard. This slice is
one of two decomposed from the same request; the sibling slice `0030_02` does the identical treatment
for `/ptp:prd-full`.

## Goals

- A user can run `/ptp:brainstorm-full model:fable.high <request>` and both phases run at `fable.high`
  instead of `opus.high`.
- An absent token leaves behavior byte-identical to today (`opus.high` default).
- An invalid or duplicate `model:` token STOPs in the outer session — reporting the offending
  candidate(s) and the two valid enums — **before** the change-id is allocated and **before** any branch
  is cut or subagent spawned.
- No new grammar/validation/refusal documentation is added anywhere — `commands/brainstorm-full.md` and
  `skills/ptp-brainstorm-full/SKILL.md` only reference `ptp-run-at-model`'s existing section.

## Non-goals

- Does **not** touch `/ptp:prd-full` (`commands/prd-full.md`, `skills/ptp-prd-full/SKILL.md`) — that is
  the sibling slice `0030_02`.
- Does **not** add `/ptp:prd-full` to the `ptp-run-at-model` supporting-callers sentence (slice
  `0030_02`).
- Does **not** re-document the token grammar, validation, or refusal contract — those stay single-
  sourced in `ptp-run-at-model`.
- Does **not** add any persisted config key for a default target — the token stays per-invocation.
- Does **not** change Phase A / Phase B behavior other than the executing model/effort target.

## Alternatives considered

- **Parse inside the `ptp-brainstorm-full` skill instead of the command's outer session.** Rejected:
  `ptp-run-at-model`'s "Strip-before-use ordering" requires the parse-and-strip to run in the outer
  session **before** the branch guard. `commands/brainstorm-full.md` runs the branch guard (precondition
  3) before ever invoking the skill, so parsing inside the skill would let an invalid token fire *after*
  a branch was cut — violating the contract. The reference commands (`brainstorm.md`, `prd.md`) both
  parse in the outer session for this reason.
- **A persisted config key for the default target.** Rejected: out of scope and contrary to the
  established per-invocation, no-persisted-config design. The request is explicitly "support the model
  tag," which is the existing token.

## Design

**`commands/brainstorm-full.md`.** In "## Preconditions (outer session, abort-guaranteeing — checked
first, in order)", insert the `model:` parse as the new **precondition 2**, after the `codex.mode`
guaranteed-abort (precondition 1) and before change-id allocation (now precondition 3) and the branch
guard (now precondition 4). The step mirrors `commands/brainstorm.md`'s parse-and-strip block:

- **Absent** → target = `opus.high`; proceed with `$ARGUMENTS` as given.
- **Exactly one valid candidate** → strip it from `$ARGUMENTS` before change-id allocation; target = the
  resolved `<model>.<effort>` literal.
- **Invalid** (bad model, bad effort, wrong shape, or more than one candidate) → **STOP in the outer
  session**, before change-id allocation, before the branch guard, before any subagent spawn, reporting
  the offending candidate(s) and the two valid enums (`sonnet|opus|haiku|fable`,
  `low|medium|high|xhigh`).

The step references `ptp-run-at-model`'s "Optional caller-side `model:` override token" section for the
grammar/validation and does **not** restate it. "## Model/effort posture" is updated to describe
`opus.high` as the overridable default. "## What this command does" passes the resolved target (default
`opus.high` or the valid override) to the `ptp-brainstorm-full` skill, which applies it to both phases.

**`skills/ptp-brainstorm-full/SKILL.md`.** Add a `target` row to the "## Inputs" table:
*"A `<model>.<effort>` literal — `opus.high` by default, or the caller's resolved `model:` override;
resolved once by `commands/brainstorm-full.md`'s outer session."* Replace the standalone line
"There is no effort/model input. Both phases run at `opus.high` via `ptp-run-at-model`." with a
statement that both phases run at the resolved `target` (default `opus.high`) and that the skill
consumes the already-resolved target and does **not** re-parse a `model:` token (mirroring
`skills/ptp-prd/SKILL.md`). In "## Phase A — brainstorm" and "## Phase B — review", replace each
`ptp-run-at-model` "at `opus.high`" with "at the resolved `target`".

**`skills/ptp-run-at-model/SKILL.md`.** In "## Optional caller-side `model:` override token", extend the
sentence that enumerates supporting callers to also list `/ptp:brainstorm-full` (and its skill
`skills/ptp-brainstorm-full`). (The sibling slice `0030_02` adds `/ptp:prd-full` to the same sentence.)

**Version + README.** Add a `## Version history` row to `README.md` following the `0.1.38` entry's
pattern, and bump `.claude-plugin/plugin.json` + `.claude-plugin/marketplace.json`. The concrete target
is `0.2.0` → `0.2.1`; resolve the exact next version at apply time relative to then-current HEAD.

## Risks & edge cases

- **Precondition ordering.** The parse must precede change-id allocation and the branch guard; getting
  this wrong would let an invalid token cut a throwaway branch or contaminate the derived `<desc>`.
  Mitigated by mirroring `commands/brainstorm.md` and inserting the step as precondition 2 (after only
  the `codex.mode` guaranteed-abort, which spawns/cuts nothing).
- **Restating the grammar.** The temptation is to re-explain the token rules. Mitigated by the
  reference-only discipline: both files link to `ptp-run-at-model`'s section.
- **Shared-file coordination with `0030_02`.** Both slices edit the same supporting-callers sentence in
  `ptp-run-at-model`. This slice adds only `/ptp:brainstorm-full`; `0030_02` adds `/ptp:prd-full`. If
  applied in story order the second slice sees the first's edit and appends. No conflict for this slice
  applied first.
- **Version-number drift.** The concrete number resolves at apply time; if `0030_02` ships first the
  numbers still increment monotonically because each bumps from then-current HEAD.
- **`main=codex` interaction.** Unchanged and already covered by `ptp-run-at-model` ("Interaction with
  `main=codex`"): the override only selects among Claude Agent-tool models and is inert when
  `main=codex`. No edit needed here.

## Impact

- **Affected spec capability:** `run-at-model` (`openspec/specs/run-at-model/spec.md`) — extended via a
  spec delta, mirroring how `0028_01` extended it for `/ptp:brainstorm`.
- **Backwards compatibility:** N/A — pre-production plugin. Absent-token behavior is byte-identical to
  today.
- **Docs:** `README.md` version-history row added; version bumped in `plugin.json` + `marketplace.json`.
- **No migration / telemetry implications.**

## Success criteria

- `/ptp:brainstorm-full model:fable.high <request>` runs both phases at `fable.high` (verifiable by
  reading the command + skill: the resolved target flows to both `ptp-run-at-model` invocations).
- `/ptp:brainstorm-full <request>` with no token runs both phases at `opus.high` (unchanged).
- `/ptp:brainstorm-full model:gpt5.high <request>` STOPs in the outer session before the branch guard /
  change-id allocation, reporting the offending token and valid enums.
- `commands/brainstorm-full.md` and `skills/ptp-brainstorm-full/SKILL.md` reference — never restate —
  `ptp-run-at-model`'s override section.
- `skills/ptp-run-at-model/SKILL.md`'s supporting-callers sentence lists `/ptp:brainstorm-full`.
- `README.md` has a new version row; `plugin.json` + `marketplace.json` versions match and are bumped.
- `npx -y openspec validate 0030_01_brainstorm-full-model-tag --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0030_01_brainstorm-full-model-tag\brainstorm.md`
- Part of splitting "also prd-full and brainstorm-full should support the model tag" into slices
  `0030_01` (brainstorm-full) and `0030_02` (prd-full). This slice depends on no other slice (lowest
  story). Reference precedent: `0028_01` (the original `/ptp:brainstorm` + `/ptp:prd` override).
