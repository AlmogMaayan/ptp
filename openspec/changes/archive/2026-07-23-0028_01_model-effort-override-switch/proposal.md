## Why

`/ptp:brainstorm` and `/ptp:prd` always run their work at the hardcoded `opus.high` target via
`ptp-run-at-model`. There is currently no per-invocation way to run one of these two commands at a
different model/effort without editing the command file — the user wants an opt-in
`model:<model>.<effort>` token they can add to a single invocation's argument text.

## What Changes

- Add an optional `model:<model>.<effort>` token, recognized anywhere in the argument text of
  `/ptp:brainstorm` and `/ptp:prd`, that overrides the `opus.high` default for that invocation only.
- `<model>` must be one of `sonnet`, `opus`, `haiku`, `fable`; `<effort>` must be one of `low`,
  `medium`, `high`, `xhigh` — the same enums the Agent tool and `ptp-run-at-model`'s effort table
  already use.
- Parsing/stripping happens in the outer session, before change-id derivation (`brainstorm`) or
  selector/free-text classification (`prd`), so the token never leaks into the request text.
- An invalid token (bad model, bad effort, wrong shape, or more than one token) causes the command to
  refuse and stop before any branch guard or subagent spawn — never a silent fallback to `opus.high`.
- Omitting the token is byte-identical to today's behavior.
- The token grammar, validation, and refusal contract are documented once, in
  `skills/ptp-run-at-model/SKILL.md` (the existing single source of truth for "the caller supplies the
  target"), and referenced by `commands/brainstorm.md`, `commands/prd.md`, and `skills/ptp-prd/SKILL.md`.

## Context

`skills/ptp-run-at-model/SKILL.md` already generalizes the *mechanism* for running a command's work at
a deterministic model+effort — the caller passes a `<model>.<effort>` literal (or "read from
`effort.md`"), and the skill spawns one foreground subagent at that target. What's missing is a way for
the **user** to supply that literal for a single invocation instead of the command always hardcoding
`opus.high`. `commands/brainstorm.md` (step "Run steps 2–8 via `ptp-run-at-model` at `opus.high`") and
`skills/ptp-prd/SKILL.md` (section "Run at model — `ptp-run-at-model` at `opus.high`", which
`commands/prd.md` invokes once and which then calls `ptp-run-at-model` once per targeted epic) are the
two call sites the user wants this for.

## Goals

1. `/ptp:brainstorm model:fable.high <request>` runs the brainstorm work in a `fable` subagent with the
   `high` effort directive, instead of `opus.high`.
2. `/ptp:prd model:sonnet.medium <selector>` runs each targeted epic's PRD authoring in a `sonnet`
   subagent with the `medium` effort directive, instead of `opus.high`.
3. The token is recognized anywhere in the argument text, not just as the first token.
4. An invalid token STOPs the command immediately (outer session, no spawn, no branch cut) with the bad
   token and the two valid enums reported.
5. No token present → identical to today.
6. The grammar/validation/refusal rule is documented exactly once and referenced by both call sites.

## Non-goals

- Extending the override to any other `ptp-run-at-model` caller (`plan`, `plan-multiple`, the review
  family, `archive`/`master`/deploy, `apply`) — out of scope for this change.
- A new persisted `ptp` config key — this is a per-invocation argument, not a setting written to
  `config.json` (contrast with `codex.model`/`codex.reasoningEffort` from 0025_01, which are persisted).
- Validating that the chosen model is actually available/entitled at runtime — only the 4-value model
  enum and 4-value effort enum are checked; an unavailable-but-syntactically-valid model surfaces as an
  Agent-tool spawn failure, not a ptp-level check.
- Any change to `ptp-agent-roles`/`main=codex` resolution — the override only ever selects among the
  4 Claude Agent-tool models; it has no effect when the resolved main agent is `codex`.

## Alternatives considered

### Option A — Document the token once in `ptp-run-at-model`, parse-and-strip per command (CHOSEN)

Add a new section to `skills/ptp-run-at-model/SKILL.md` describing the optional `model:<model>.<effort>`
token: grammar, the two 4-element valid sets, strip-before-use ordering, at-most-one-token rule, and
the refuse-and-stop contract for invalid input. `commands/brainstorm.md` and `skills/ptp-prd/SKILL.md`
(+ `commands/prd.md`'s Inputs section) each add a short parse-and-strip step for their own argument
grammar, then reference the shared rule.

- **Risk:** low — additive; absent-token behavior is unchanged on every existing path.
- **Effort:** low — one new section in an existing skill plus a few lines in two command files and one
  skill file.
- **Reversibility:** high — pure markdown contract; deleting the section and its two references reverts
  to today's hardcoded-`opus.high` behavior exactly.
- **Blast radius:** three files touched, plus `commands/prd.md`'s Inputs line for discoverability — the
  rule lives in one place so the two call sites can't drift on validation semantics.
- **Why it wins:** matches ptp's established SSOT pattern (`ptp-branch-guard` owns branch safety,
  `ptp-change-selector` owns id grammar, `ptp-codex-mode` owns codex config resolution,
  `ptp-run-at-model` owns "caller supplies the target") — a natural, small extension of a rule
  `ptp-run-at-model` already states.

### Option B — A dedicated new sibling skill (`ptp-model-override`)

A brand-new skill owning the token grammar + validation, invoked by both commands.

- **Tradeoff:** cleanly separates "how the target is resolved" (`ptp-run-at-model`) from "how a
  command's raw arguments become that target" (the new skill).
- **Cost:** disproportionate for a switch scoped to exactly two commands — it would need its own
  "which callers use this" documentation, mirroring boilerplate `ptp-run-at-model` already carries.
  0025_01 rejected an analogous split (`ptp-codex-flags` vs. extending `ptp-codex-mode`) for the same
  duplication-risk reason.
- **Rejected because:** disproportionate to scope; `ptp-run-at-model` is the natural, already-referenced
  home.

### Option C — Inline the parsing rule separately in each command file

Rejected outright: two independent restatements of the same grammar/validation/refusal rule guarantee
drift (e.g. one command's valid-model list going stale relative to the other's) and contradict the SSOT
pattern used everywhere else in this codebase.

## Design

### Token grammar

```
model:<model>.<effort>
```

- `<model>` ∈ `{sonnet, opus, haiku, fable}` — the Agent tool's `model` parameter enum.
- `<effort>` ∈ `{low, medium, high, xhigh}` — `ptp-run-at-model`'s existing effort-directive table keys.
- **Two-stage detect-then-validate** (deliberately split so "wrong shape → refuse" is achievable):
  - **Detect** a *candidate*: a whitespace-delimited token that **begins with the lowercase literal
    `model:`** — bounded by start-of-string or whitespace on the left and whitespace or end-of-string
    on the right, so a substring inside a larger word (e.g. `premodel:opus.high`, `x=model:opus.high`)
    is **not** a candidate. Detection keys on the `model:` prefix alone, **not** on a dot-bearing
    pattern.
  - **Validate** each candidate against the exact grammar
    `model:<one of sonnet|opus|haiku|fable>.<one of low|medium|high|xhigh>`. A candidate that begins
    with `model:` but does **not** match this exactly — missing/empty effort (`model:opus`,
    `model:opus.`), empty model (`model:.high`), an unknown name, or extra dots — is a
    **recognized-but-invalid** token that **refuses**; it does NOT fall through as "absent".
  - Matched case-sensitively: only the lowercase `model:` prefix is scanned for, so a capitalized
    variant (`Model:Fable.High`) is never a candidate and falls through as **absent** (default
    `opus.high`) — the one deliberate documented exception to "a `model:`-shaped token refuses".
- At most one candidate is recognized; **two or more** `model:` candidates → refuse, reporting **all
  detected candidates** (not "last wins", and not a single "offending token" — the offense is the
  multiplicity).

### Parsing/stripping (outer session, before each command's own grammar)

1. Scan the raw argument text for a whitespace-delimited *candidate* beginning with the lowercase
   literal `model:` (a `model:` substring inside a larger word is not a candidate).
2. Validate each candidate against the exact `model:<model>.<effort>` grammar:
   - **Valid** (exactly one candidate, matching the two enums) → becomes the literal target passed to
     `ptp-run-at-model`, replacing `opus.high`, and is stripped from the text before applying the
     command's existing grammar (change-id detection for `brainstorm`; free-text/selector
     classification for `prd`).
   - **Invalid** (a `model:`-prefixed candidate with a bad model, bad effort, or wrong shape — e.g.
     `model:opus`, `model:.high`, `model:opus.` — or more than one candidate) → STOP immediately,
     before the branch guard or any subagent spawn, reporting the offending candidate(s) and the two
     valid enums. A `model:`-prefixed candidate never silently falls through as absent.
   - **Absent** (no `model:`-prefixed candidate at all) → proceed exactly as today, target =
     `opus.high`.

This ordering matters: an invalid token must abort before branch-guard evaluation or change-id/epic
allocation runs, so no throwaway work happens ahead of a refusal.

### Call-site changes

- **`skills/ptp-run-at-model/SKILL.md`** — new section documenting the token grammar, the two valid
  sets, strip-before-use ordering, the at-most-one-token rule, and the refuse-don't-fallback contract.
- **`commands/brainstorm.md`** — step 1 ("Pick the change id") gains a preceding parse-and-strip
  sub-step per the shared rule; the "Run steps 2–8 via `ptp-run-at-model` at `opus.high`" instruction
  becomes "at the resolved target (`opus.high` by default, or the valid `model:` override)."
- **`commands/prd.md`** — the Inputs section documents the optional `model:` token, and the
  "Branch safety" section performs the parse-and-strip-and-validate **in the outer session, before its
  own free-text-vs-selector classification and free-text branch-name derivation** (both of which read
  raw `$ARGUMENTS`) and **before the branch guard runs** — because prd.md derives the free-text branch
  name from `$ARGUMENTS` and cuts the branch *before* it invokes `ptp-prd`. An invalid token STOPs here,
  before the branch guard. prd.md then passes the token-free `$ARGUMENTS` and the resolved target to the
  `ptp-prd` skill.
- **`skills/ptp-prd/SKILL.md`** — the "Run at model" section receives the already-token-free
  `$ARGUMENTS` and the resolved target from `commands/prd.md`'s outer session, applies its existing
  selector projection / free-text `<desc>` derivation to that clean text, and passes the resolved
  target to each per-epic `ptp-run-at-model` invocation (replacing the hardcoded `opus.high`).

### Interaction with `main=codex`

If `ptp-agent-roles` resolves `main=codex`, the `model:` override (naming only one of the 4 Claude
Agent-tool models) has no effect on that branch — Codex model/effort continue to come from
`codex.model`/`codex.reasoningEffort` per `ptp-codex-mode`, unaffected by this change (documented
non-goal, not silently ignored).

## Risks & edge cases

- **A `model:`-shaped literal appearing in legitimate prose** (e.g. a request that contains the literal
  substring "model:fable.high") — accepted tradeoff of "anywhere in the text" parsing, documented in
  both command files.
- **Multiple tokens** (`model:fable.high model:opus.low`) → refuse, not "last wins".
- **Case variants** (`Model:Fable.High`) → do not match the token pattern at all (only exact lowercase
  `model:` is scanned for), so they fall through as absent, not as a recognized-but-invalid token — a
  deliberate, documented simplification.
- **`/ptp:prd` targeting multiple epics** (e.g. `epic:all model:sonnet.low`) — the same resolved
  override applies to every per-epic `ptp-run-at-model` invocation in the sequence, consistent with
  today's "same `opus.high` for every epic" behavior.
- **`main=codex`** — the override is irrelevant to that branch (see Design above); documented, not
  silently dropped.

## Impact

- Affected capability: `run-at-model` (the brainstorm-adoption requirement gains the override) and
  `prd-authoring` (the `ptp-prd` skill requirement gains the override). Spec deltas below.
- Backwards-compatible: omitting `model:` is byte-identical to current behavior.
- No migration, no telemetry, no new config keys. `README.md` is unaffected (this is not a persisted
  config setting) — no doc update required there.

## Success criteria

1. `skills/ptp-run-at-model/SKILL.md` documents the optional `model:<model>.<effort>` token: grammar,
   the two 4-element valid sets, strip-before-use ordering, at-most-one-token rule, and the
   refuse-and-stop contract.
2. `commands/brainstorm.md` parses and strips `model:` from `$ARGUMENTS` before change-id derivation
   and passes the resolved target to its `ptp-run-at-model` invocation.
3. `commands/prd.md` parses, validates, and strips `model:` from `$ARGUMENTS` in its outer session —
   before its own free-text classification, branch-name derivation, and branch guard — and passes the
   token-free `$ARGUMENTS` plus the resolved target into `skills/ptp-prd/SKILL.md`, which consumes them
   (without re-parsing) and applies the resolved target to each per-epic `ptp-run-at-model` invocation.
4. An invalid `model:` token causes the command to refuse and stop before any branch guard or subagent
   spawn, reporting the offending token and the valid enums.
5. Omitting `model:` entirely is byte-identical to today's behavior.
6. `npx -y openspec validate 0028_01_model-effort-override-switch --strict` passes.

## Source

`openspec/changes/0028_01_model-effort-override-switch/brainstorm.md` (interactive brainstorm; the user
directly confirmed scope, token-position grammar, and invalid-input handling via clarifying questions).
