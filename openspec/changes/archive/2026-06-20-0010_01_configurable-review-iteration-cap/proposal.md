# Proposal — 0010_01_configurable-review-iteration-cap

## Why

The ptp review/codex loop protocol hardcodes its iteration cap at 5 — both in the
`ptp-review-loop` skill (`MAX_ITERATIONS = 5`, "fixed at 5 / not configurable in v1") and verbatim
across the four loop command files ("the iteration cap (5)", "Iteration cap is 5 and is not
configurable"). A user who wants more (or fewer) review→fix iterations before the loop gives up has
no knob. This slice makes the cap configurable through the **same** layered-config mechanism
`codex.mode` already uses (global user config overridden by project config), defaulting to 5 so
today's behavior is preserved exactly.

## What Changes

- Add a new layered-config key `review.maxIterations` (JSON shape `{ "review": { "maxIterations":
  <int> } }`, default `5`) resolved with the identical layered read + forgiving-reader posture that
  `ptp-codex-mode` documents for `codex.mode`.
- Make `skills/ptp-review-loop/SKILL.md` **resolve** `MAX_ITERATIONS` from that layered config at
  the start of a loop run, replacing the hardcoded constant — including the state-table row and the
  "fixed at 5 / not configurable" hard rule.
- Update the four loop command files' verbiage — `commands/review-loop.md`,
  `commands/codex-review-loop.md`, `commands/review-plan-loop.md`,
  `commands/codex-review-plan-loop.md` — from "the iteration cap (5)" / "Iteration cap is 5 and is
  not configurable" to "the configured iteration cap (default 5)" / "configurable via
  `review.maxIterations` in ptp config; default 5".
- Add a new `review-loop` spec capability stating the configurable cap and its forgiving resolution.

## Context

This repository is the source of the `ptp` Claude Code plugin — a documentation/instruction plugin
made of **markdown skills and commands**; there is no compiled code. "Implementation" here means
editing the resolver prose and the state table + hard rule in `skills/ptp-review-loop/SKILL.md` and
the verbiage in the four loop command files. There is no executable test suite; verification is
contract review of the markdown plus `npx -y openspec validate --strict`.

The canonical layered-config pattern already exists: `skills/ptp-codex-mode/SKILL.md` resolves
`codex.mode` by reading the global `~/.claude/ptp/config.json` first, then the project
`<repo>/.claude/ptp/config.json` overriding key-by-key, with a forgiving reader that treats any
missing file / missing key / unparseable JSON / out-of-enum value as the default and **never throws,
never STOPs over a config typo**. This slice mirrors that posture exactly for the new
`review.maxIterations` key — the only substantive difference being the validity test (positive
integer `>= 1` instead of enum membership).

Part of splitting the request "make the codex/review loop iteration cap configurable (same way
codex.mode is, user config overridden by project), default 5" into slices
`0010_01_configurable-review-iteration-cap` and `0010_02_config-editor-review-iteration-cap`. Slice
02 depends on this slice (01). Slice 01 makes the **reader** (`ptp-review-loop`) honor the key and
the hand-edited-JSON path work; slice 02 adds `review.maxIterations` to the interactive `/ptp:config`
editor and `skills/ptp-config`'s parameter registry. This slice deliberately does **not** touch
`commands/config.md` or `skills/ptp-config` — that is slice 02's territory.

## Goals

- The review/codex loop iteration cap is configurable via the layered `review.maxIterations` key,
  read with the same global-then-project precedence as `codex.mode`.
- The default is `5`, reproducing today's behavior byte-for-byte when no config is present.
- The reader is forgiving: each layer is evaluated independently — a missing file / missing key /
  unparseable JSON / invalid value in a layer is ignored, leaving the prior valid layer in force; the
  cap falls back to `5` only when no layer supplies a valid value. The reader never throws or STOPs.
- A valid value is a positive integer `>= 1`, with no upper bound enforced.
- `ptp-review-loop`'s state table and hard rule no longer claim the cap is "fixed at 5 / not
  configurable"; they describe the layered resolution instead.
- The four loop command files' verbiage agrees with the skill: configurable, default 5.

## Non-goals

- The interactive `/ptp:config` editor and `skills/ptp-config`'s parameter registry — that is slice
  02. This slice does not modify `commands/config.md` or `skills/ptp-config/SKILL.md`.
- A per-invocation `--max-iterations` CLI flag — config is the asked-for mechanism; a flag is
  explicitly not added.
- Enforcing an upper bound / clamping large values — YAGNI; a user who sets a large value gets it.
- Re-reading config mid-loop — the cap is resolved once at the start of a run and held fixed.

## Alternatives considered

- **Namespaced object `review.maxIterations`, mirroring `{ "codex": { "mode": … } }` (CHOSEN).**
  Reuses the exact two-file precedence and forgiving-reader posture the codebase already documents
  for `codex.mode` and that users already understand. Namespacing under `review` leaves room for
  future `review.*` keys. Purely additive; default 5 preserves today's behavior. This is exactly
  what the request ("same way use codex is configured") asks for.
- **Flat top-level key `{ "maxIterations": 5 }` (REJECTED).** One less nesting level but diverges
  from the `{ "codex": { "mode": … } }` precedent, pollutes the config root, and gives no home for
  future review keys. The request explicitly says "same way" as the namespaced `codex.mode`.
- **CLI flag `--max-iterations` (REJECTED).** The current hard rule explicitly states there is no
  such flag in v1, and the request is specifically about a config file "the same way use codex is
  configured". Adds a parsing surface the loop commands do not have. YAGNI for this slice.

## Design

**`skills/ptp-review-loop/SKILL.md` (modify).** Add a short resolution section that mirrors
`ptp-codex-mode`'s "Resolution" prose: read global `~/.claude/ptp/config.json` then project
`<repo>/.claude/ptp/config.json` overriding key-by-key, extract `review.maxIterations`, validate it
is a positive integer (`>= 1`), and — evaluating each layer independently — ignore any layer with a
missing file / missing key / parse error / invalid value, leaving the prior valid layer in force and
falling back to the default `5` only when no layer supplies a valid value — with the explicit
reader-posture clause "never crash, never STOP over a config typo" carried over verbatim from
`ptp-codex-mode`. Change the in-conversation state-table row
`| MAX_ITERATIONS | 5 | constant (not configurable in v1) |` to describe `MAX_ITERATIONS` as
*resolved from `review.maxIterations` (layered config), default 5*. Replace the hard rule "Iteration
cap is fixed at 5. There is no `--max-iterations` flag in v1…" with one stating the cap is resolved
from `review.maxIterations` (default 5), there is no CLI flag, and — unchanged — if the cap is hit
the loop reports and stops, never silently incrementing past it. Resolution happens once at the
start of the run; the value is then the constant it is today for that run.

**The four loop command files (modify).** In each of `commands/review-loop.md`,
`commands/codex-review-loop.md`, `commands/review-plan-loop.md`,
`commands/codex-review-plan-loop.md`: change the intro "the iteration cap (5)" to "the configured
iteration cap (default 5)" and the hard rule "Iteration cap is **5** and is not configurable" to a
line stating the cap is configurable via `review.maxIterations` in ptp config, default 5. No other
behavior in these files changes.

**New `review-loop` spec capability.** `specs/review-loop/spec.md` adds the requirement that the cap
is resolved from layered config with default 5 and the forgiving posture, with scenarios mirroring
`codex-mode`'s: default-5-when-absent, project-overrides-global, valid-positive-integer-honored,
no-valid-value-anywhere → default 5, an-invalid-layer-is-ignored-retaining-the-prior-valid-layer, and
reaching-the-cap reports and stops.

## Risks & edge cases

- **Invalid value must fall back, never STOP.** A string `"5"`, a float `5.5`, `0`, `-1`, or `true`
  causes its layer to be ignored — the prior valid layer remains in force, and the cap is the default
  5 only when no layer supplies a valid value, with the same forgiving posture as an out-of-enum
  `codex.mode`. Scenarios assert this; the resolver prose carries the "never crash, never STOP over a
  config typo" posture clause verbatim.
- **A user setting a very large value** (e.g. `100000`) → honored; no upper bound enforced
  (documented non-goal). The user owns the cost of a high cap.
- **Drift between the resolver and the 4 command files.** All five files must agree the cap is
  configurable with default 5. A verification task greps for any lingering "not configurable" /
  "fixed at 5" wording across the skill and the four commands.
- **Slice-boundary leak.** `skills/ptp-config/SKILL.md` and `commands/config.md` must NOT be
  modified in this slice. A verification task confirms neither is touched.
- **Behavior preservation.** Default 5 reproduces every existing run exactly; nothing a current user
  does breaks (no config file, no `review` key, or malformed config all yield 5).

## Impact

- Affected spec capability: new `review-loop` capability (spec delta in this slice's
  `specs/review-loop/spec.md`).
- Affected code/docs: `skills/ptp-review-loop/SKILL.md` (resolver prose + state-table row + hard
  rule) and the four loop command files (verbiage only).
- Backwards compatibility: N/A break — purely additive; default 5 preserves today's behavior.
- Telemetry / migration: none. No README change required for this slice (the editor-facing
  documentation lands with slice 02's `/ptp:config` entry); the hand-edited-JSON path is documented
  in the skill prose.

## Success criteria

- `skills/ptp-review-loop/SKILL.md` resolves `MAX_ITERATIONS` from `review.maxIterations` via the
  layered global-then-project read, default 5, with the forgiving "never throw, never STOP" posture.
- The skill's state-table row and hard rule no longer claim the cap is "fixed at 5 / not
  configurable" and instead describe the layered resolution; reaching-the-cap behavior is unchanged.
- A valid value is a positive integer `>= 1`; invalid values fall back to 5.
- The four loop command files describe the cap as "the configured iteration cap (default 5)" /
  configurable via `review.maxIterations`.
- `skills/ptp-config/SKILL.md` and `commands/config.md` are unmodified (slice boundary held).
- `npx -y openspec validate 0010_01_configurable-review-iteration-cap --strict` passes.

## Source

- Brainstorm: `openspec/changes/0010_01_configurable-review-iteration-cap/brainstorm.md`
- Canonical layered-config pattern to mirror: `skills/ptp-codex-mode/SKILL.md` (the `codex.mode`
  resolver) and `openspec/specs/codex-mode/spec.md` (scenario style).
- Hardcoded cap being replaced: `skills/ptp-review-loop/SKILL.md` (state table + hard rule) and the
  four loop command files `commands/review-loop.md`, `commands/codex-review-loop.md`,
  `commands/review-plan-loop.md`, `commands/codex-review-plan-loop.md`.
- Cross-reference: part of splitting the request "make the codex/review loop iteration cap
  configurable (same way codex.mode is, user config overridden by project), default 5" into slices
  `0010_01_configurable-review-iteration-cap` and `0010_02_config-editor-review-iteration-cap`.
  Slice 02 depends on this slice (01).
