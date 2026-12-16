# Brainstorm — 0030_02_prd-full-model-tag

## Context

The opt-in, per-invocation `model:<model>.<effort>` override token (e.g. `model:sonnet.medium`) lets a
user override a command's hardcoded `opus.high` default target for a single invocation, with no
persisted config. It was introduced in `0028_01` (commit `1c4a344`, released `0.1.38`) for
`/ptp:brainstorm` and `/ptp:prd`, and its grammar / two-stage detect-then-validate recognition /
refusal contract / strip-before-use ordering live in **exactly one place** —
`skills/ptp-run-at-model/SKILL.md` under "## Optional caller-side `model:` override token". Supporting
commands own only the parse-and-strip step for their own outer session and reference that section.
Sibling slice `0030_01` extends the token to `/ptp:brainstorm-full`.

`/ptp:prd-full` (`commands/prd-full.md` + orchestration skill `skills/ptp-prd-full/SKILL.md`) currently
hardcodes `opus.high` for both Phase A (author) and Phase B (review) `ptp-run-at-model` invocations,
with no override. Unlike `/ptp:brainstorm-full`, `/ptp:prd-full` takes an **epic selector** (bare id,
`epic:XXXX`, `story:NN`, `epic:XXXX story:NN`, or omit = all active epics) and may target **multiple
epics**, running author→gate→review per epic in sequence.

This change (slice 2 of 2) extends the existing token to `/ptp:prd-full`, mirroring the reference
implementation in `commands/prd.md` (which already parses the token for `/ptp:prd`), so one resolved
target applies uniformly to every targeted epic.

## Goal

Let a user write `/ptp:prd-full model:sonnet.medium epic:0031` (or any selector) and have every targeted
epic's author + review phases run at `sonnet.medium` instead of `opus.high`, with an invalid token
refusing before any branch is cut — reusing the exact contract already in `ptp-run-at-model`, adding
**zero** new grammar documentation.

## Options considered

### Option A — Mirror `/ptp:prd`'s outer-session parse-and-strip, thread one resolved `target` through `ptp-prd-full` to every epic (RECOMMENDED)

`commands/prd-full.md` gains a "Parse the `model:` override" step that mirrors `commands/prd.md`'s block
and its ordering relative to the epic-selector resolution and branch-name derivation: it scans raw
`$ARGUMENTS`, resolves Absent → `opus.high` / one-valid → strip + resolved literal / Invalid → STOP in
the outer session, and **references** the `ptp-run-at-model` grammar section. The resolved `target` is
threaded into `ptp-prd-full`, which gains a `target` Inputs row and replaces every hardcoded `opus.high`
in Phase A / Phase B with "the resolved `target`", reusing the one target for every epic in its
author→gate→review loop. The `ptp-run-at-model` supporting-callers sentence appends `/ptp:prd-full`.

- **What it changes:** `commands/prd-full.md`, `skills/ptp-prd-full/SKILL.md`, one sentence in
  `skills/ptp-run-at-model/SKILL.md`; plus README version-history row + version bump.
- **Risk / blast radius:** Low. Documentation-only edits to Markdown command/skill files; no code
  logic. Proven by `0028_01` (for `/ptp:prd`) and `0030_01` (for `/ptp:brainstorm-full`).
- **Effort:** Low–medium.
- **Reversibility:** Trivially reversible.
- **Interaction with existing specs:** Extends the `run-at-model` capability exactly as `0028_01` /
  `0030_01` did.

### Option B — Parse inside the `ptp-prd-full` skill instead of the command's outer session

- **Rejected.** `ptp-run-at-model`'s "Strip-before-use ordering" requires the parse to run in the outer
  session **before** the command's own branch-name derivation and branch guard.
  `commands/prd-full.md` resolves the epic selector (which drives branch-name derivation) and runs the
  branch guard in the outer session before invoking the skill; parsing inside the skill would let an
  invalid token fire after a branch was cut. `commands/prd.md` parses in the outer session for exactly
  this reason (its free-text branch name is derived from raw `$ARGUMENTS`).

### Option C — Per-epic override (a different target per epic)

- **Rejected.** `/ptp:prd`'s established contract is that one resolved target applies uniformly to
  every epic in the invocation. A per-epic override has no selector syntax and contradicts the
  single-target design. Out of scope.

## Recommendation

**Option A** — the faithful extension of the established pattern, mirroring `commands/prd.md` for the
epic-selector argument shape and reusing the single-sourced contract, adding no new grammar
documentation.

## Key design decisions / assumptions

- **Mirror `prd.md`, not `brainstorm.md`, for the argument shape.** `/ptp:prd-full`'s argument is an
  epic selector that can target multiple epics; the reference for ordering (parse before free-text
  classification / selector resolution / branch-name derivation) is `commands/prd.md`.
- **Precondition ordering.** `commands/prd-full.md`'s Preconditions are: (1) resolve `codex.mode` [the
  only guaranteed-abort — STOPs with zero work], (2) resolve the epic selector via `ptp-prd` projection
  [nothing-to-do → exit without cutting a branch], (3) branch guard. The `model:` parse is a cheap
  read-only parse and, per the "Strip-before-use ordering" contract, must run **before** the selector
  resolve/project step (so an invalid token STOPs before the resolution and before the branch-name is
  derived) and **before** the branch guard. **Assumption:** the parse slots in as the new precondition
  **2** — after the `codex.mode` guaranteed-abort (precondition 1), before the epic-selector resolution
  (now precondition 3) and the branch guard (now precondition 4). Both the `codex.mode` STOP and the
  `model:` invalid-token STOP are pre-branch, pre-spawn aborts, so their relative order does not affect
  correctness; keeping `codex.mode` first minimizes churn and keeps the cheapest hard-abort first.
- **One target for every epic.** The single resolved target is reused for every epic's
  author→gate→review cycle in the multi-epic loop — matching `/ptp:prd`'s "one resolved target applies
  uniformly to every epic."
- **Version bump is per-slice.** This slice ships as its own commit/PR; it carries its own README row +
  `plugin.json`/`marketplace.json` bump. The exact number resolves at apply time relative to
  then-current HEAD: if `0030_01` landed `0.2.1`, this bumps `0.2.1` → `0.2.2`; if applied before
  `0030_01`, bump the then-current version by one patch.
- **The skill does not re-parse the token** — it consumes the already-resolved `target`, exactly as
  `skills/ptp-prd/SKILL.md` documents for its own `target` input.

## Dependency on 0030_01

This slice depends on `0030_01` only for two shared, additive touches — **not** for any code:

1. **The `ptp-run-at-model` supporting-callers sentence.** `0030_01` adds `/ptp:brainstorm-full` to the
   enumeration; this slice appends `/ptp:prd-full`. Applied in story order, this slice sees `0030_01`'s
   edit and appends. If `0030_01` has not landed at apply time, this slice adds both entries as needed so
   the enumeration is complete and accurate.
2. **Version-bump ordering.** This slice bumps from whatever `0030_01` landed.

The command+skill files (`commands/prd-full.md`, `skills/ptp-prd-full/SKILL.md`) are disjoint from
`0030_01`'s (`commands/brainstorm-full.md`, `skills/ptp-brainstorm-full/SKILL.md`), so there is no code
conflict.

## Source

Part of splitting "also prd-full and brainstorm-full should support the model tag" into slices
`0030_01` (brainstorm-full) and `0030_02` (prd-full). This is slice `0030_02`; it depends on `0030_01`
for the shared supporting-callers sentence and version-bump ordering only.
