# Proposal — 0025_01_codex-model-effort-config

## Why

Every ptp skill/command that shells out to Codex hardcodes `codex exec -s read-only` with no model or
reasoning-effort override, so Codex always runs at whatever is in the user's own `~/.codex/config.toml`
— ptp offers no way to pin the Codex model or effort the way it already pins `codex.mode`. This change
lets ptp itself pass an explicit, layered-config-driven model/effort override.

## What Changes

- Add two new layered-config keys under the existing `codex` block: `codex.model` (string, e.g.
  `gpt-5.6`) and `codex.reasoningEffort` (string, one of `minimal|low|medium|high`).
- Extend `skills/ptp-codex-mode/SKILL.md` (the codex-config resolution SSOT) to resolve both keys —
  global then project, project overriding key-by-key, forgiving reader, default = unset — and to own a
  single **canonical flag-append rule**: append `-m <model>` when `codex.model` is set and
  `-c model_reasoning_effort=<effort>` when `codex.reasoningEffort` is set, both before the trailing
  stdin `-`, keeping `-s read-only`.
- Update all 16 `codex exec -s read-only` call sites to reference the flag-append rule (append the
  resolved flags only when configured) instead of hardcoding the bare invocation.
- Extend the `skills/ptp-config/SKILL.md` parameter registry with `codex.model` (string kind) and
  `codex.reasoningEffort` (enum kind) so `/ptp:config` can set them; preserve the safe merge-write.
- Document both keys in `README.md` §Configuration and update the "currently only `codex.mode`"
  parameter-menu note.
- Default (both keys unset) is byte-identical to today's behavior: `codex exec -s read-only -`.

## Context

ptp already configures *whether* the Codex reviewer runs (`codex.mode`, resolved by
`skills/ptp-codex-mode/SKILL.md`) and *how many* iterations a review loop runs
(`review.maxIterations`, resolved by `skills/ptp-review-loop/SKILL.md`), both settable via the
`/ptp:config` writer (`skills/ptp-config/SKILL.md`) and documented in `README.md` §Configuration
(~lines 120-215). There is currently no ptp-owned way to configure the Codex *model* or *reasoning
effort*: the literal `codex exec -s read-only` appears in 16 files with no `-m`/`-c` override, so Codex
inherits the user's global `~/.codex/config.toml` settings.

The canonical invocation is defined primarily in `skills/ptp-review-loop/SKILL.md` and
`commands/codex-review.md` / `commands/codex-review-plan.md` (the "closed-book protocol"); the other
review skills (`skills/ptp/SKILL.md`, `skills/ptp-review-brainstorm-full/SKILL.md`,
`skills/ptp-review-prd-full/SKILL.md`), the `review-*-full` commands, the `codex-review*`/`-loop`
commands, and `agents/ptp-review.md` reference or restate the same
`printf '%s' "$PROMPT" | codex exec -s read-only -` pattern. Any model/effort wiring must land in one
authoritative place to avoid drifting across all 16 files.

## Goals

- A user can set `codex.model` and/or `codex.reasoningEffort` in the global and/or project ptp config
  (project overriding global key-by-key) and have ptp append the corresponding `-m` / `-c` flag to
  every `codex exec` invocation.
- Each key resolves independently: setting only one appends only that flag.
- With both keys unset (the default), ptp appends no override flags — behavior is byte-identical to
  today (Codex uses the user's own `~/.codex/config.toml`).
- The resolver is forgiving: a missing file / missing key / unparseable JSON / wrong-type / out-of-set
  value resolves to "unset" (no flag) and never crashes or STOPs the command.
- `/ptp:config` can set both keys through its existing target → parameter → value flow.
- The flags apply to every `codex exec` regardless of entry path: mode-gated dual-reviewer commands
  and the always-Codex `/ptp:codex-*` explicit-override commands alike.

## Non-goals

- Not changing `codex.mode` semantics or the mode gate (whether the Codex phase runs). Model/effort
  are orthogonal — they configure *how* Codex runs once invoked.
- Not validating that a configured model exists or that an effort value is one Codex accepts at
  runtime — ptp passes the flag through; Codex is the authority on rejecting a bad value.
- Not altering the `-s read-only` sandbox posture, the stdin (`-`) protocol, or the Superpowers
  (non-Codex) reviewer.
- Not adding any new config file, location, or precedence layer — reuse the existing two layered files.

## Alternatives considered

- **Option A — extend `ptp-codex-mode` to own all `codex.*` resolution + the flag-append rule
  (CHOSEN).** Additive to the existing codex-config SSOT; the mode contract is untouched; call sites
  gain a one-line reference. Risk low, effort low-moderate, reversibility high (pure markdown; removing
  the keys reverts to today's unset→no-flag behavior). Blast radius: 16 files gain a reference line,
  but the *rule* lives in one place so drift is structurally prevented. Wins because it matches ptp's
  "one skill owns the rule" pattern (`ptp-branch-guard`, `ptp-change-selector`, `ptp-codex-mode`) and
  keeps mode + model + effort in one authoritative file.
- **Option B — a dedicated sibling skill (`ptp-codex-flags`).** Cleanly separates "whether Codex runs"
  from "how Codex runs", but adds a second skill that reads the same two config files with the same
  forgiving posture — exactly the duplication `ptp-codex-mode` exists to prevent — and a second file
  every call site must reference. Rejected: a subsection *within* Option A gives the same conceptual
  separation without a second file to keep in sync.
- **Option C — inline the flag logic at each of the 16 call sites.** Rejected outright: 16
  restatements of the append rule guarantee drift and contradict the SSOT pattern the codebase uses.

## Design

**Resolution (added to `ptp-codex-mode`, mirroring its `codex.mode` block).** For each key, iterate
global then project config; take the last layer whose value is valid. `codex.model` is valid when it
is a non-empty string; `codex.reasoningEffort` is valid when it is one of `minimal|low|medium|high`.
Any missing file / key / parse error / wrong type / out-of-set value leaves the prior value, ultimately
"unset". The two keys resolve independently.

**Canonical flag-append rule (added to `ptp-codex-mode`).** Assemble the invocation as
`codex exec -s read-only [ -m <model> ] [ -c model_reasoning_effort=<effort> ] -`: append `-m <model>`
iff `model` is set, append `-c model_reasoning_effort=<effort>` iff `effort` is set, both before the
trailing stdin `-`; `-s read-only` always kept; prompt still piped via `printf '%s' "$PROMPT" | … -`.
Model ids and effort words are single space-free tokens, so no extra shell quoting is needed. Both
unset yields exactly `codex exec -s read-only -` — today's literal invocation. The rule is orthogonal
to `codex.mode` and applies to every `codex exec` (mode-gated and `/ptp:codex-*` explicit alike).

**Call sites.** The canonical definers — `skills/ptp-review-loop/SKILL.md`, `commands/codex-review.md`,
`commands/codex-review-plan.md` — carry the fuller wording that references the rule at their invocation
line. The remaining 13 files add a one-line reference wherever they describe the `codex exec`
invocation; where a file only mentions Codex narratively without showing the literal command, the
reference is added only where the invocation is actually described (verified per file during apply).

**Writer (`ptp-config` registry).** Add `codex.model` (`kind: "string"`) and `codex.reasoningEffort`
(`kind: "enum"`, values `minimal|low|medium|high`). The `string` kind needs a value-selection branch
(free-text prompt; reject empty/whitespace, re-prompt). The safe merge-write is preserved: `codex`
parent created if absent, STOP if `codex` is a non-object, never clobber `deploy`/`codex.mode`/`review`
/unknown keys. The parameter menu, error-handling table, and hard rules grow entries for both keys.

**README §Configuration.** Add subsections/rows for both keys (meaning, default-unset "no override /
uses your `~/.codex/config.toml`", layered precedence, `/ptp:config` support) and update the
"currently only `codex.mode`" note.

## Risks & edge cases

- **Empty-string `codex.model`** → treated as unset (no `-m`); resolver requires a non-empty string, so
  no malformed `-m ` with a missing argument is emitted.
- **Out-of-set `reasoningEffort`** (e.g. `turbo`, `xhigh`) → ignored (no `-c`), mirroring `codex.mode`
  out-of-enum handling. `/ptp:config` only ever writes the four valid values; a hand-edited bad value
  is dropped by the forgiving reader.
- **Only one key set** → only that flag appended; the other omitted (independent resolution).
- **Non-object `codex` parent on read** (e.g. `"codex":"auto"`) → forgiving reader finds no
  `model`/`effort` and emits no flag (never crashes); the writer STOPs, unchanged.
- **Codex rejects a valid-shaped but unknown model/effort at runtime** → surfaces as a Codex error to
  the user, not a ptp failure (explicit non-goal).
- **`codex.mode = off`** with model/effort set → no `codex exec` runs, so the flags are simply never
  used; no conflict (orthogonal, unused config is harmless).
- **Drift across 16 files** → mitigated structurally by the SSOT rule; only the reference line is
  duplicated, not the logic.

## Impact

- Affected spec capabilities: `openspec/specs/codex-mode/spec.md` (adds resolution + flag-append
  requirements) and `openspec/specs/config/spec.md` (registry now holds four parameters; adds
  string-kind value selection for the two new keys; safe merge-write extended to their parents).
- Backwards-compatibility: fully backwards compatible — both keys default to unset, preserving today's
  exact `codex exec -s read-only -` invocation. N/A — pre-production plugin.
- Docs: `README.md` §Configuration updated. Possible plugin version bump / changelog row per repo
  convention (evaluated during apply — see `tasks.md`).
- Telemetry / migration: none.

## Success criteria

- `skills/ptp-codex-mode/SKILL.md` documents resolution of `codex.model` + `codex.reasoningEffort`
  (layered, forgiving, default-unset) and the canonical flag-append rule (flags before `-`, keep
  `-s read-only`, no sandbox loosening, both-unset = today's invocation).
- All 16 `codex exec -s read-only` call sites reference the flag-append rule rather than hardcoding the
  bare invocation (verified by grep during apply).
- `skills/ptp-config/SKILL.md` registry contains both keys with the correct kinds; error-handling table
  and hard rules cover them; safe merge-write preserved.
- `README.md` §Configuration documents both keys, default-unset behavior, layered precedence, and
  `/ptp:config` support; the parameter-menu note is updated.
- Default behavior (both unset) is byte-identical to today: `codex exec -s read-only -`.
- `npx -y openspec validate 0025_01_codex-model-effort-config --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0025_01_codex-model-effort-config\brainstorm.md`
- Existing patterns referenced: `skills/ptp-codex-mode/SKILL.md` (codex.mode resolution),
  `skills/ptp-review-loop/SKILL.md` (maxIterations resolver), `skills/ptp-config/SKILL.md` (writer
  registry), `README.md` §Configuration.
