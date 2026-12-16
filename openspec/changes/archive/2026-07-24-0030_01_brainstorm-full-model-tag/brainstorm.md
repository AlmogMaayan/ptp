# Brainstorm — 0030_01_brainstorm-full-model-tag

## Context

The ptp plugin ships an opt-in, per-invocation `model:<model>.<effort>` override token (e.g.
`model:fable.high`) that lets a user override a command's hardcoded `opus.high` default target for a
single invocation. It was introduced in `0028_01` (commit `1c4a344`, released as `0.1.38`) for
`/ptp:brainstorm` and `/ptp:prd`. The token's grammar, two-stage detect-then-validate recognition,
and refusal contract live in **exactly one place** — `skills/ptp-run-at-model/SKILL.md` under
"## Optional caller-side `model:` override token". Supporting commands each own only the
parse-and-strip step for their own outer session and **reference** that section rather than restating
it.

`/ptp:brainstorm-full` (command `commands/brainstorm-full.md` + orchestration skill
`skills/ptp-brainstorm-full/SKILL.md`) currently hardcodes `opus.high` for both its Phase A
(brainstorm) and Phase B (review) `ptp-run-at-model` invocations, with **no** override support. Its
"## Model/effort posture" section explicitly states both phases run at `opus.high` with no variant.

This change (slice 1 of 2 — the sibling slice `0030_02` does the same for `/ptp:prd-full`) extends the
existing token to `/ptp:brainstorm-full`. It is a pure extension of an established, single-sourced
pattern to one more structurally-analogous call site.

## Goal

Let a user write `/ptp:brainstorm-full model:fable.high <request>` and have both phases run at
`fable.high` instead of `opus.high`, with an invalid token refusing before any branch is cut — reusing
the exact contract already documented in `ptp-run-at-model`, adding **zero** new grammar
documentation.

## Options considered

### Option A — Mirror the `/ptp:brainstorm` parse-and-strip in the outer session, pass a resolved `target` through the skill (RECOMMENDED)

`commands/brainstorm-full.md` gains a "Parse the `model:` override" step in its Preconditions block
that mirrors `commands/brainstorm.md`'s own block: it scans raw `$ARGUMENTS`, resolves Absent →
`opus.high` / one-valid → strip + resolved literal / Invalid → STOP in the outer session, and
**references** the `ptp-run-at-model` grammar section without restating it. The resolved `target` is
threaded into the `ptp-brainstorm-full` skill, which gains a `target` Inputs row (mirroring
`skills/ptp-prd/SKILL.md`) and replaces every hardcoded `opus.high` in Phase A / Phase B with "the
resolved `target`". The `ptp-run-at-model` supporting-callers sentence is extended to list
`/ptp:brainstorm-full`.

- **What it changes:** `commands/brainstorm-full.md`, `skills/ptp-brainstorm-full/SKILL.md`,
  one sentence in `skills/ptp-run-at-model/SKILL.md`; plus README version-history row + version bump.
- **Risk / blast radius:** Low. Documentation-only edits to Markdown command/skill files; no code
  logic. The pattern is proven by `0028_01`. The only subtlety is precondition ordering.
- **Effort:** Low–medium.
- **Reversibility:** Trivially reversible (revert the Markdown edits).
- **Interaction with existing specs:** Extends the `run-at-model` capability exactly as `0028_01`
  did for `/ptp:brainstorm`.

### Option B — Parse inside the `ptp-brainstorm-full` skill instead of the command's outer session

Move the token parse into the orchestration skill so the command stays thinner.

- **Rejected.** The single source of truth (`ptp-run-at-model`'s "Strip-before-use ordering") mandates
  the parse-and-strip run in the **outer session before the command's own branch-name derivation and
  branch guard**. `commands/brainstorm-full.md` runs the branch guard as precondition 3 in the outer
  session, *before* the skill is ever invoked — so an invalid token parsed inside the skill would fire
  *after* a branch was already cut, violating the contract. The reference implementations
  (`brainstorm.md`, `prd.md`) both parse in the outer session for exactly this reason.

### Option C — Add a persisted config key for the default target instead of a per-invocation token

- **Rejected.** Out of scope and contrary to the established design: the `model:` token is deliberately
  per-invocation with **no** persisted config. A config key is a different feature; the request is
  explicitly "support the model tag."

## Recommendation

**Option A.** It is the faithful extension of the established, single-sourced pattern — mirroring the
exact reference implementation (`commands/brainstorm.md`) and reusing the exact contract
(`ptp-run-at-model`), adding no new grammar documentation.

## Key design decisions / assumptions

- **Precondition ordering (the one real subtlety).** `commands/brainstorm-full.md`'s Preconditions are
  ordered: (1) resolve `codex.mode` [the only guaranteed-abort — a missing `codex` under `required`
  STOPs with zero work], (2) allocate the change id, (3) branch guard. The `model:` parse is a cheap
  read-only string parse and, per the `ptp-run-at-model` "Strip-before-use ordering" contract, must run
  **before** the change-id allocation (so the token never contaminates the derived `<desc>`) and
  **before** the branch guard (so an invalid token STOPs before any branch is cut). The `codex.mode`
  `required`-STOP is an even cheaper guaranteed abort that legitimately stays first (it spawns nothing
  and cuts nothing). **Assumption:** the parse slots in as the new precondition **2** — after the
  `codex.mode` guaranteed-abort check, before change-id allocation and the branch guard. Both the
  `codex.mode` STOP and the `model:` invalid-token STOP are pre-branch, pre-spawn aborts, so their
  relative order does not affect correctness; placing the token parse second keeps the cheapest
  hard-abort first while satisfying the strip-before-derivation requirement.
- **Both phases share the one resolved target.** Phase A and Phase B both currently run at `opus.high`;
  the override replaces that single default with the one resolved literal for the whole invocation —
  matching how `/ptp:prd`'s override applies uniformly to every epic.
- **Version bump is per-slice.** This slice ships as its own commit/PR; per the repo convention of one
  version bump per shipped feature/commit, it carries its own README row + `plugin.json`/
  `marketplace.json` bump. The exact number resolves at apply time relative to then-current HEAD
  (current `0.2.0` → `0.2.1`); sibling slice `0030_02` bumps again from whatever this slice landed.
- **The skill does not re-parse the token** — it consumes the already-resolved `target`, exactly as
  `skills/ptp-prd/SKILL.md` documents for its own `target` input.

## Source

Part of splitting "also prd-full and brainstorm-full should support the model tag" into slices
`0030_01` (brainstorm-full) and `0030_02` (prd-full). This is slice `0030_01`; it has no dependency on
`0030_02`.
