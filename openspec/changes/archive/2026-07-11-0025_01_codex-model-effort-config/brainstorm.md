# Brainstorm — 0025_01_codex-model-effort-config

Autonomous design brainstorm (produced under `/ptp:plan` autonomous mode — no clarifying questions;
assumptions documented inline). Design-quality exploration that feeds `proposal.md` / `design.md`.

## Context

Every ptp skill/command that shells out to Codex hardcodes `codex exec -s read-only` with **no**
`-m/--model` flag and **no** `-c model_reasoning_effort=…` override. Codex therefore always runs at
whatever the user has set in their own `~/.codex/config.toml`. ptp already lets the user configure
*whether* the Codex reviewer runs (`codex.mode`, resolved in `skills/ptp-codex-mode/SKILL.md` from
layered config) and *how many* review iterations run (`review.maxIterations`, resolved in
`skills/ptp-review-loop/SKILL.md`), both via the `/ptp:config` writer
(`skills/ptp-config/SKILL.md`) and both documented in `README.md` §Configuration. There is currently
**no** ptp-owned way to pin the Codex *model* or *reasoning effort* — the user wants ptp itself to
pass an explicit override (the user's chosen "option 2"), configurable through the same layered
config as `codex.mode`.

The literal string `codex exec -s read-only` appears in **16 files** (grep-confirmed): the review
skills (`ptp`, `ptp-review-loop`, `ptp-review-brainstorm-full`, `ptp-review-prd-full`), the
`review-*-full` commands, the `codex-review*` / `codex-review-*-loop` commands, and
`agents/ptp-review.md`. The canonical invocation is defined primarily in
`skills/ptp-review-loop/SKILL.md` and `commands/codex-review.md` / `commands/codex-review-plan.md`
(the "closed-book protocol"); the other files reference or restate the same
`printf '%s' "$PROMPT" | codex exec -s read-only -` pattern.

## Goals

1. Add two new **independently-resolving** config keys under the existing `codex` block:
   - `codex.model` (string, e.g. `"gpt-5.6"`) → when set, ptp appends `-m <model>` to every
     `codex exec` invocation.
   - `codex.reasoningEffort` (string, one of `minimal|low|medium|high`) → when set, ptp appends
     `-c model_reasoning_effort=<effort>`.
2. Resolution + precedence **identical to `codex.mode`**: global `~/.claude/ptp/config.json` merged
   first, project `<repo>/.claude/ptp/config.json` overriding key-by-key; forgiving reader — a
   missing file / missing key / unparseable JSON / wrong-type value all fall back to "unset" (emit no
   flag); never crash, never STOP over a config typo.
3. Default for **both** keys = unset → ptp appends **no** override flags, preserving today's exact
   behavior (Codex runs at the user's own `~/.codex/config.toml`).
4. Every `codex exec -s read-only` call site appends the resolved flags **only when configured**,
   keeps `-s read-only`, keeps the stdin `-`, and never passes any sandbox-loosening flag.
5. `/ptp:config` can set both keys via its existing data-driven target → parameter → value flow.
6. `README.md` §Configuration documents both keys, their default-unset behavior, the layered
   precedence, and that `/ptp:config` sets them.

## Non-goals

- **Not** changing `codex.mode` semantics or the mode gate (whether the Codex phase runs). Model /
  effort are orthogonal — they configure *how* the codex CLI runs once invoked, not *whether*.
- **Not** validating that the configured model actually exists or that the effort value is one Codex
  accepts at runtime — ptp passes the flag through; Codex is the authority on rejecting a bad value.
- **Not** touching the Superpowers (non-Codex) reviewer, the `-s read-only` sandbox posture, or the
  closed-book/stdin protocol.
- **Not** adding any new config file, config location, or precedence layer — reuse the existing two
  layered files.
- **Not** making the flags apply to any non-`codex-exec` process.

## Alternatives considered

### Option A — Extend `ptp-codex-mode` to own all `codex.*` resolution + the flag-append rule (CHOSEN)

`skills/ptp-codex-mode/SKILL.md` is already the single source of truth for resolving `codex.*` config
from the layered files. Extend it to also resolve `codex.model` and `codex.reasoningEffort`, and add a
short **canonical flag-append rule** section that the 16 call sites reference instead of restating.

- **Risk:** low — additive to an existing SSOT; the mode-resolution contract is untouched.
- **Effort:** low-moderate — one skill grows a resolution block + a flag-append block; call sites gain
  a one-line reference.
- **Reversibility:** high — pure markdown contract; removing the keys reverts to today's behavior
  (unset → no flag).
- **Blast radius:** the 16 call-site files gain a reference line, but the *rule* lives in one place, so
  drift is structurally prevented.
- **Why it wins:** matches ptp's established "one skill owns the rule" pattern (`ptp-branch-guard`
  owns branch safety, `ptp-change-selector` owns id grammar, `ptp-codex-mode` owns codex config).
  Keeping mode + model + effort in one authoritative skill means a reader looking for "how is Codex
  configured?" finds everything in one file.

### Option B — A dedicated new sibling skill (`ptp-codex-flags`)

Put the model/effort resolution + flag-append rule in a brand-new skill, leaving `ptp-codex-mode`
scoped to just the gate.

- **Tradeoff:** cleanly separates "whether Codex runs" (mode gate) from "how Codex runs once invoked"
  (model/effort flags) — a defensible conceptual split.
- **Cost:** adds a second skill that must be kept in sync with `ptp-codex-mode` (both read the same two
  config files with the same forgiving posture), and a second file every call site must reference.
  Two skills describing the same layered-read posture is exactly the drift `ptp-codex-mode` was
  created to prevent.
- **Rejected because:** the duplication cost outweighs the conceptual tidiness; `ptp-codex-mode`
  already resolves `codex.*` and is the natural home. (A subsection *within* A gives the same
  conceptual separation without a second file.)

### Option C — Inline the flag logic at each of the 16 call sites

Reject outright: 16 independent restatements of "append `-m` when set, `-c model_reasoning_effort=`
when set" guarantee drift and contradict the SSOT pattern the codebase already uses.

## Design

### Resolution (added to `ptp-codex-mode`, mirroring its `codex.mode` block)

```
model = unset                                   # default
for path in [ ~/.claude/ptp/config.json,        # global first
              <repo>/.claude/ptp/config.json ]: # then project (overrides)
    if file exists and parses as JSON and obj.codex?.model is a non-empty string:
        model = obj.codex.model
# missing file / key / parse error / non-string / empty → leave prior value (ultimately unset)

effort = unset                                  # default
for path in [ global, project ]:
    if file exists and parses as JSON and obj.codex?.reasoningEffort ∈ {minimal, low, medium, high}:
        effort = obj.codex.reasoningEffort
# out-of-set / non-string / missing → leave prior value (ultimately unset)
```

`model` and `effort` resolve **independently** — one may be set without the other. The reader is
forgiving exactly like the `codex.mode` reader: an out-of-set `reasoningEffort` (e.g. `"turbo"`) or a
non-string `model` is ignored (→ unset → no flag), never a STOP.

### Canonical flag-append rule (added to `ptp-codex-mode`, referenced by all call sites)

Given resolved `model` / `effort`, the codex invocation is assembled as:

```
codex exec -s read-only [ -m <model> ] [ -c model_reasoning_effort=<effort> ] -
```

- Append `-m <model>` **iff** `model` is set.
- Append `-c model_reasoning_effort=<effort>` **iff** `effort` is set.
- Both flags go **before** the trailing stdin `-` marker; `-s read-only` is always kept; the prompt is
  still piped via `printf '%s' "$PROMPT" | … -`.
- Neither flag is quoted specially: `<model>` and `<effort>` are single tokens (a model id like
  `gpt-5.6`, an effort like `high`), so `-m gpt-5.6 -c model_reasoning_effort=high` survives the
  `printf … | codex exec … -` pattern without extra quoting. (Both keys are constrained token-shaped
  values — no spaces — so no shell-quoting hazard arises.)
- Both-unset (the default) yields exactly `codex exec -s read-only -` — today's literal invocation,
  byte-for-byte.

The 16 call sites replace their hardcoded `codex exec -s read-only -` with a reference:
*"assemble the codex invocation per the `ptp-codex-mode` flag-append rule (append the resolved
`-m`/`-c model_reasoning_effort=` flags when `codex.model` / `codex.reasoningEffort` are set)."*
`ptp-review-loop` and `codex-review.md` / `codex-review-plan.md` — the canonical definers — carry the
fuller wording; the rest reference it.

### Orthogonality to `codex.mode`

The flag-append rule applies to **every** `codex exec` regardless of how the phase was entered — both
the mode-gated dual-reviewer commands (which only reach `codex exec` when `codex.mode` lets the Codex
phase run) and the always-Codex `/ptp:codex-*` explicit-override commands (which bypass the mode gate
but still assemble the same invocation). Model/effort never affect the mode decision.

### Writer (`ptp-config` registry)

Add two registry entries (the flow is data-driven — new entries auto-appear in the menu):

- `codex.model` — `kind: "string"` (new kind; free-text value, written verbatim as a JSON string).
- `codex.reasoningEffort` — `kind: "enum"`, values `minimal | low | medium | high` (constrained
  menu; never writes an out-of-set value).

The existing safe merge-write is preserved: `codex` parent created as `{}` if absent, STOP if `codex`
exists but is not an object, never clobber `deploy` / `codex.mode` / `review` / unknown keys. The
error-handling table and hard rules grow rows for the two new keys. A new `string` kind needs a
value-selection branch (free-text prompt; a reasonable non-empty-string validation — reject empty /
whitespace-only, re-prompt) added to step 4.

### README §Configuration

Add subsections/rows for `codex.model` and `codex.reasoningEffort` alongside `codex.mode`: meaning,
default-unset "no override, uses your `~/.codex/config.toml`" behavior, layered precedence, and that
`/ptp:config` sets them. Update the "currently only `codex.mode`" parameter-menu note to list all
three codex keys plus `review.maxIterations`.

## Risks & edge cases

- **Empty-string `codex.model`** (`"codex":{"model":""}`) → treated as unset (no `-m`); the resolver
  requires a non-empty string. Prevents emitting a malformed `-m ` with no argument.
- **Out-of-set `reasoningEffort`** (e.g. `"turbo"`, `"xhigh"`) → ignored (no `-c`), mirroring
  `codex.mode` out-of-enum handling. ptp never passes a value Codex would reject *because ptp put it
  there*; only writer-menu values (the four valid) are ever written by `/ptp:config`, and a
  hand-edited bad value is dropped by the forgiving reader.
- **Only one of the two set** → only that flag is appended; the other is omitted. Independent
  resolution guarantees this.
- **Non-object `codex` parent** on read (e.g. `"codex":"auto"`) → the forgiving *reader* simply finds
  no `model`/`effort` and emits no flag (never crashes); the *writer* (`ptp-config`) STOPs, unchanged.
- **Shell quoting** — model ids and effort words are single tokens with no spaces, so
  `-m gpt-5.6 -c model_reasoning_effort=high` needs no extra quoting through
  `printf '%s' "$PROMPT" | codex exec … -`. (Assumption: model ids remain space-free; documented
  below.)
- **Codex rejects a valid-shaped but unknown model/effort at runtime** → that surfaces as a Codex
  error to the user, not a ptp failure; ptp's job is only to pass the configured flag through
  (explicit non-goal).
- **Drift across 16 files** — mitigated structurally by the SSOT rule: only the reference line is
  duplicated, not the logic.
- **`codex.mode = off`** with `codex.model`/`effort` set → no `codex exec` runs at all, so the flags
  are simply never used. No conflict (they are orthogonal; unused config is harmless).

## Success criteria

1. `skills/ptp-codex-mode/SKILL.md` documents resolution of `codex.model` + `codex.reasoningEffort`
   (layered, forgiving, default-unset) and the canonical flag-append rule (flags before `-`, keep
   `-s read-only`, no sandbox loosening).
2. All 16 `codex exec -s read-only` call sites reference the flag-append rule (append resolved flags
   only when set) rather than hardcoding the bare invocation.
3. `skills/ptp-config/SKILL.md` registry contains `codex.model` (string) and `codex.reasoningEffort`
   (enum minimal|low|medium|high); its error-handling table + hard rules cover both; safe merge-write
   preserved.
4. `README.md` §Configuration documents both keys, default-unset behavior, layered precedence, and
   `/ptp:config` support; the parameter-menu note is updated.
5. Default behavior (both unset) is byte-identical to today: `codex exec -s read-only -`.
6. `npx -y openspec validate 0025_01_codex-model-effort-config --strict` passes.

## Assumptions

- **Config key names**: `codex.model` and `codex.reasoningEffort` (camelCase `reasoningEffort` to
  match the existing `review.maxIterations` camelCase convention, not the snake_case Codex CLI key).
- **Effort valid set** = `minimal | low | medium | high` (Codex's documented reasoning-effort levels).
  The writer constrains to these four; the reader forgives anything outside.
- **Model is a free string** (no enum) — model ids evolve faster than ptp releases; validating them in
  ptp would rot. The writer accepts any non-empty string; the user is responsible for a valid id.
- **Model ids are space-free single tokens**, so no shell-quoting beyond the existing pattern is
  needed. If a future model id contained spaces this would need revisiting (documented risk).
- **Home-dir resolution** for the global config path reuses whatever `ptp-codex-mode` /
  `ptp-config` already do (Windows `C:\Users\<user>\.claude\…`, POSIX `$HOME/.claude/…`).
- **SSOT placement** = Option A (extend `ptp-codex-mode`), per the analysis above.

## Recommendation

**Option A.** Extend `skills/ptp-codex-mode/SKILL.md` to resolve `codex.model` +
`codex.reasoningEffort` and to own the canonical flag-append rule; have the 16 call sites reference it;
extend the `ptp-config` registry and README §Configuration. Smallest coherent change, matches ptp's
existing SSOT pattern, default behavior unchanged.
