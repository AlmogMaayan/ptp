# Brainstorm — 0028_01_model-effort-override-switch

Interactive brainstorm (user answered clarifying questions directly; no autonomous-mode assumptions
needed for scope/syntax/invalid-input — those were confirmed with the user).

## Context

`/ptp:brainstorm` and `/ptp:prd` each hardcode target `opus.high` when invoking the **`ptp-run-at-model`**
skill (see `skills/ptp-run-at-model/SKILL.md`'s documentation table: brainstorm, brainstorm-only, plan,
plan-multiple, the review family, and prd/prd-full all currently target `opus.high`). `ptp-run-at-model`
already generalizes the *mechanism* — "the caller always supplies the target" (a `<model>.<effort>`
literal, or "read line 1 of `effort.md`") — but neither command exposes any way for the **user** to
supply a different literal for a single invocation. The user wants an opt-in `model:<model>.<effort>`
token they can embed in the command's free-text argument to override the default for that invocation
only, e.g. `/ptp:brainstorm model:fable.high do the thing`.

## Goals

1. `/ptp:brainstorm` and `/ptp:prd` each accept an optional `model:<model>.<effort>` token anywhere in
   their argument text.
2. The token is parsed and stripped in the **outer session**, before any subagent is spawned — the
   remaining text is treated as the real request (`brainstorm`) or selector set (`prd`), unaffected by
   the token's presence/position.
3. Valid `<model>` ∈ `{sonnet, opus, haiku, fable}` (the Agent tool's own model enum). Valid `<effort>`
   ∈ `{low, medium, high, xhigh}` (the same set `ptp-run-at-model`'s effort-directive table already
   defines).
4. If the token is present and valid, it becomes the literal target passed to `ptp-run-at-model` for
   *this invocation only* — replacing the command's hardcoded `opus.high` default. Nothing persists to
   config; this is a per-invocation override, not a new config key.
5. If the token is present but does not parse as `<one of 4 models>.<one of 4 efforts>`, the command
   **refuses and stops** before spawning anything — reports the bad token and the valid enum.
6. If absent, behavior is byte-identical to today: `opus.high`.
7. The parsing/validation/precedence rule is documented in exactly one place
   (`ptp-run-at-model`'s `SKILL.md`, which already owns "the caller supplies the target") and referenced
   by both call sites rather than restated per-command.

## Non-goals

- **Not** extending the switch to any other `ptp-run-at-model` caller (`plan`, `plan-multiple`, the
  review family, `archive`/`master`/deploy, `apply`) — scoped to `brainstorm` and `prd` only, per
  explicit user choice.
- **Not** a new `ptp` config key — this is a per-invocation argument, not a persisted setting (contrast
  with `codex.model`/`codex.reasoningEffort`, which *are* persisted config from 0025_01).
- **Not** validating that the chosen model is actually available/entitled at runtime — ptp validates
  only that the token is one of the 4 known model names and 4 known effort levels; a model name that's
  syntactically valid but unavailable to the user's account surfaces as an Agent-tool spawn failure, not
  a ptp-level check.
- **Not** changing `ptp-agent-roles`/`main=codex` resolution — the override only ever selects among the
  `main=claude` direction's models (the Agent tool's `model` param); it does not affect which agent
  (`claude` vs `codex`) runs the main work.

## Alternatives considered

### Option A — Document the token grammar once in `ptp-run-at-model`, parse-and-strip per command (CHOSEN)

Add a new section to `skills/ptp-run-at-model/SKILL.md` — the existing single source of truth for "the
caller supplies the target" — describing the optional `model:<model>.<effort>` token: its grammar, the
two 4-element valid sets, the strip-before-use rule, and the refuse-don't-fallback contract for an
invalid token. `commands/brainstorm.md` and `skills/ptp-prd/SKILL.md` (+ `commands/prd.md`'s Inputs
section) each add a short parse-and-strip step specific to their own argument grammar (brainstorm: a
description + optional change-id; prd: one or more selectors), then reference the shared rule instead
of restating it.

- **Risk:** low — additive; when the token is absent, every existing code path is unchanged.
- **Effort:** low — one new section in an existing skill, plus a few lines added to two command files
  and one skill file.
- **Reversibility:** high — pure markdown contract; deleting the new section and the two references
  reverts to today's hardcoded-`opus.high` behavior exactly.
- **Blast radius:** three files touched (`ptp-run-at-model` SKILL.md, `commands/brainstorm.md`,
  `skills/ptp-prd/SKILL.md`) plus `commands/prd.md`'s Inputs line for discoverability — the rule itself
  lives in one place, so the two call sites can't drift on validation semantics.
- **Why it wins:** matches ptp's established SSOT pattern (`ptp-branch-guard` owns branch safety,
  `ptp-change-selector` owns id grammar, `ptp-codex-mode` owns codex config resolution,
  `ptp-run-at-model` owns "caller supplies the target") — this is a natural, small extension of a rule
  `ptp-run-at-model` already states, not a new mechanism.

### Option B — A dedicated new sibling skill (`ptp-model-override`)

Put the token grammar + validation in a brand-new skill that both commands invoke.

- **Tradeoff:** cleanly separates "how the target is resolved by the skill" (`ptp-run-at-model`) from
  "how a command's raw arguments become that target" (the new skill).
- **Cost:** for a switch scoped to exactly two commands, a whole new file is disproportionate — it adds
  a skill that itself needs a "which callers use this" table, mirroring boilerplate `ptp-run-at-model`
  already carries. Two skills touching the same "target resolution" concern is exactly the kind of
  split `ptp-codex-mode`/`ptp-run-at-model`'s own history warns against (see 0025_01's rejected Option
  B, same reasoning).
- **Rejected because:** disproportionate to the two-command scope; `ptp-run-at-model` is the natural,
  already-referenced home.

### Option C — Inline the parsing rule separately in `commands/brainstorm.md` and `skills/ptp-prd/SKILL.md`

Reject outright: two independent restatements of "parse `model:<model>.<effort>`, validate against the
same two 4-element sets, strip before use, refuse on bad input" guarantee drift (e.g. one command's
valid-model list going stale relative to the other's) and contradict the SSOT pattern the codebase
already uses everywhere else.

## Design

### Token grammar

```
model:<model>.<effort>
```

- `<model>` ∈ `{sonnet, opus, haiku, fable}` — exactly the Agent-tool `model` parameter's enum (see the
  Agent tool schema and `ptp-run-at-model`'s "spawns ONE foreground subagent … at that model" step).
- `<effort>` ∈ `{low, medium, high, xhigh}` — exactly `ptp-run-at-model`'s existing *Effort as a prompt
  directive* table keys.
- The token may appear **anywhere** in the command's argument text (leading, trailing, or embedded
  mid-sentence) — per the user's explicit choice over "first-token-only."
- At most one `model:` token is recognized; if more than one appears, treat it as malformed input (same
  refuse-and-stop path as an unparseable token — ambiguous, not a "last one wins" silent choice).

### Parsing/stripping (per command, before target resolution)

Each command's own outer-session step (already the point where it reads `$ARGUMENTS` for its existing
grammar — the description+optional-id for brainstorm, the selector set for prd) additionally:

1. Scans the raw argument text for a token matching `model:\S+\.\S+` (whitespace-delimited).
2. If found, removes it from the text before applying its own existing grammar (change-id detection for
   brainstorm; selector/free-text classification for prd) — so `model:fable.high` never gets mistaken
   for part of a description or misparsed as a selector.
3. Validates the extracted `<model>.<effort>` against the two 4-element sets above.
   - **Valid** → this literal becomes the target passed to `ptp-run-at-model` in place of `opus.high`.
   - **Invalid** (bad model name, bad effort name, wrong shape, or more than one token found) → **STOP**
     immediately, before the branch guard or any subagent spawn, reporting the offending token and the
     two valid enums. This is an outer abort-precondition — cheapest possible failure, no branch cut, no
     subagent, no silent fallback to `opus.high`.
   - **Absent** → proceed exactly as today, target = `opus.high`.

### Call-site changes

- **`commands/brainstorm.md`** — Step 1 ("Pick the change id", outer session) gains a preceding
  sub-step: parse-and-strip `model:` from `$ARGUMENTS` per the shared rule, before change-id derivation
  (so a `model:` token embedded in the request text never leaks into the derived `<desc>`). The existing
  "Run steps 2–8 via `ptp-run-at-model` at `opus.high`" instruction becomes "at the resolved target
  (`opus.high` by default, or the valid `model:` override if supplied)."
- **`commands/prd.md`** — Inputs section documents the optional `model:` token; the free-text
  classification note ("carries no `epic:`/`story:` reserved-prefix token…") gains a parallel note that
  `model:` is stripped before free-text/selector classification runs, so it's never mistaken for
  selector content or folded into a free-text description. The command still delegates the substantive
  parsing to `ptp-prd`.
- **`skills/ptp-prd/SKILL.md`** — the "Run at model — `ptp-run-at-model` at `opus.high`" section gains
  the parse-and-strip step (applied to the raw `$ARGUMENTS` before selector projection *and* before the
  free-text branch's `<desc>` derivation, since free text also reads raw `$ARGUMENTS`) and passes the
  resolved target (override or default) to each per-epic `ptp-run-at-model` invocation instead of the
  hardcoded `opus.high`.
- **`skills/ptp-run-at-model/SKILL.md`** — new section documenting the token grammar, the two valid
  sets, the strip-before-use ordering, the "at most one token" rule, and the refuse-don't-fallback
  contract, referenced by the two command surfaces above instead of restated.

### Interaction with existing outer-session ordering

Both commands already run a sequence of outer, cheap, abort-capable steps before invoking
`ptp-run-at-model` (change-id allocation for brainstorm; free-text classification + branch-guard
abort-precondition for prd). The `model:` parse-and-strip step runs **first**, before any of those —
an invalid token must abort before branch-guard evaluation or change-id/epic allocation, since none of
that work should happen only to be thrown away by a subsequent refusal.

## Risks & edge cases

- **`model:` token embedded inside what should be free-text content** (e.g. a request that legitimately
  contains the literal substring "model:fable.high" as prose) — accepted tradeoff: the token is always
  interpreted as the switch, never as literal content, since the user opted into "anywhere in the
  text" parsing. Documented in the command files so users know to avoid the literal pattern in prose.
- **Ambiguous multiple tokens** (`model:fable.high model:opus.low`) → treated as invalid input (refuse),
  not "last wins" — avoids silently picking an unintended target.
- **Case sensitivity** — `<model>`/`<effort>` are matched case-sensitively against the lowercase enum
  values (matching the Agent tool's own lowercase enum and `ptp-run-at-model`'s lowercase effort keys);
  a variant like `Model:Fable.High` is treated as not matching the token pattern at all, i.e. absent
  (falls through to default), not as an invalid-but-recognized token — since only the exact lowercase
  `model:` prefix is scanned for. This is a deliberate, documented simplification.
- **prd's per-epic loop** — when a `model:` override is supplied to `/ptp:prd` targeting multiple epics
  (e.g. `epic:all`), the same resolved override target applies to **every** per-epic
  `ptp-run-at-model` invocation in that sequence — consistent with today's "same `opus.high` for every
  epic" behavior, just substituting the override.
- **Interaction with `main=codex`** — if `ptp-agent-roles` resolves `main=codex` for the command, the
  `model:` override (which only ever names one of the 4 Claude Agent-tool models) is irrelevant to that
  branch (codex model/effort come from `codex.model`/`codex.reasoningEffort` per `ptp-codex-mode`,
  unaffected by this change) — documented as a non-goal above, not silently ignored.

## Success criteria

1. `skills/ptp-run-at-model/SKILL.md` documents the optional `model:<model>.<effort>` token: grammar,
   the two 4-element valid sets, strip-before-use ordering, at-most-one-token rule, and the
   refuse-and-stop (never silently-fallback) contract for invalid input.
2. `commands/brainstorm.md` parses and strips `model:` from `$ARGUMENTS` before change-id derivation,
   and passes the resolved target (override or default `opus.high`) to its `ptp-run-at-model`
   invocation.
3. `commands/prd.md` and `skills/ptp-prd/SKILL.md` parse and strip `model:` from `$ARGUMENTS` before
   selector projection / free-text classification, and pass the resolved target (override or default
   `opus.high`) to each per-epic `ptp-run-at-model` invocation.
4. An invalid `model:` token (bad model, bad effort, wrong shape, or more than one token) causes the
   command to refuse and stop before any branch guard or subagent spawn, reporting the offending token
   and the valid enums.
5. Omitting `model:` entirely is byte-identical to today's behavior (`opus.high`, unchanged code paths).
6. `npx -y openspec validate 0028_01_model-effort-override-switch --strict` passes.

## Assumptions

- **Scope = exactly `/ptp:brainstorm` and `/ptp:prd`**, confirmed with the user — not the broader
  opus.high family, not the full `ptp-run-at-model` caller set.
- **Token may appear anywhere in the argument text**, confirmed with the user over "first-token-only."
- **Invalid input refuses and stops** (reports the bad token + valid enums), confirmed with the user
  over "silently fall back to `opus.high`."
- **Per-invocation only, no persisted config** — matches the user's "override the default for this
  session" phrasing, interpreted as this single command invocation (there is no ptp session-state file
  to persist a broader "session" scope into, and the user's own example shows the switch given on the
  same invocation it affects).
- **Valid model set** = the Agent tool's existing 4-value enum (`sonnet`, `opus`, `haiku`, `fable`);
  **valid effort set** = `ptp-run-at-model`'s existing 4-value effort-directive table
  (`low`, `medium`, `high`, `xhigh`) — no new enums invented, both reused verbatim from existing SSOTs.

## Recommendation

**Option A.** Add the token grammar + validation + refuse-and-stop contract as a new section in
`skills/ptp-run-at-model/SKILL.md` (the existing SSOT for "caller supplies the target"); have
`commands/brainstorm.md`, `commands/prd.md`, and `skills/ptp-prd/SKILL.md` each add a short
parse-and-strip step referencing it. Smallest coherent change, matches ptp's existing SSOT pattern,
default (no `model:` token) behavior unchanged.
