# Proposal — 0027_01_agent-role-config-foundation

## Why

ptp hardcodes Claude-as-main-agent and Codex-as-reviewer everywhere; supporting the reverse
(Codex main, Claude reviewer) requires one canonical, configurable notion of "which agent is
main" before any orchestrator can be generalized. This slice lays that foundation with zero
behavior change at the default.

## What Changes

- Add a layered ptp config key `roles.main` ∈ {`claude`, `codex`}, default `claude`, resolved
  global → project (project overrides key-by-key) with the same forgiving reader posture as
  `codex.mode`.
- Add a new single-source-of-truth skill `ptp-agent-roles` that resolves `roles.main` and
  exposes the derived `{ main, reviewer }` role pair (reviewer = the agent that is not main).
- Document `roles.main` in the README `## Configuration` section (schema, default, enum,
  example, per-key caveat).
- Add `roles.main` as a selectable parameter in the `/ptp:config` interactive editor
  (`ptp-config` skill + `commands/config.md`), written via the existing safe merge-write.
- **No** orchestrator, reviewer, implementer, or apply/effort behavior changes — this slice
  only *defines* the contract; slices 0027_02/03/04 consume it.

## Context

Today the reviewer gate lives in `skills/ptp-codex-mode/SKILL.md`, which resolves
`codex.mode`/`codex.model`/`codex.reasoningEffort` from the two layered config files and gates
a Codex **reviewer** phase — while assuming Superpowers (Claude) is always the main phase. The
deterministic-model runner `skills/ptp-run-at-model/SKILL.md` spawns Claude Agent-tool
subagents for the **main** planning/implementation work. Neither has any notion of Codex being
the *main* agent; the assumption is implicit and scattered.

There is a hard architectural constraint the whole epic must respect: every `/ptp:*` command
is a Claude Code slash command, so the **Claude Code session is always the outer harness** and
Codex can never "drive" the initial command. "Main agent = Codex" therefore means the heavy
work is delegated to `codex exec` while Claude reviews in-session — the mirror of today. Given
that, the only honest primary control is a **config key**; genuine auto-detection (slice 05)
can at most pick that key's default via a best-effort heuristic.

This slice introduces that config key and a dedicated resolution skill so the four remaining
slices reference one contract instead of re-hardcoding the Claude-main/Codex-reviewer
assumption. It is deliberately inert at the default value.

## Goals

- A `roles.main` value of `claude` or `codex` resolves through the standard layered rule, with
  project overriding global, defaulting to `claude`, and never stopping over a config typo.
- `ptp-agent-roles` is the single documented source that, given the resolved `roles.main`,
  names the `main` agent and the derived `reviewer` agent.
- The README `## Configuration` section documents `roles.main`; `/ptp:config` can set it.
- With `roles.main` unset or set to `claude`, every existing ptp flow remains byte-identical.

## Non-goals

- Changing any reviewer orchestrator (`review-full`, `review-plan-full`,
  `review-brainstorm-full`, `review-prd-full`, or the `full*` family) — that is 0027_03.
- Changing `ptp-run-at-model`, `/ptp:apply`, or `/ptp:effort` to run Codex as main — that is
  0027_04.
- Generalizing `ptp-codex-mode`'s reviewer gate to point either direction — that is 0027_02.
- Any auto-detection of the driving CLI/model — that is 0027_05.
- Adding a stored `roles.reviewer` key (reviewer is always derived).

## Alternatives considered

- **Extend `ptp-codex-mode` to also own role naming** (instead of a new skill). Lower file
  count, but overloads the reviewer-gate skill with an orthogonal concern and forces slice 04
  (the implementer path) to depend on the *reviewer-gate* skill for role naming — a confusing
  coupling. Rejected; blast radius and clarity favor a dedicated skill.
- **Reuse `codex.mode` semantics with no new key.** `codex.mode` (auto/required/off) answers
  "does the reviewer Codex phase run?", an axis orthogonal to "which agent is main." A user
  with `codex.mode=off` might still want Codex as main. Conflation is semantically wrong.
  Rejected.
- **Store `roles.reviewer` explicitly too.** Allows an inconsistent `main==reviewer` state and
  duplicates the source of truth. Rejected in favor of deriving reviewer.

## Design

**Config resolution.** `roles.main` is resolved by `ptp-agent-roles` exactly as
`ptp-codex-mode` resolves `codex.mode`: read `~/.claude/ptp/config.json` then
`<repo>/.claude/ptp/config.json`, project overriding global key-by-key; accept the value only
if it parses as JSON and equals `claude` or `codex`; any missing file, missing key,
unparseable JSON, or out-of-enum value leaves the prior value (ultimately `claude`). Never
throw, never STOP.

**Derived reviewer.** `ptp-agent-roles` exposes `{ main, reviewer }` where `main` is the
resolved value and `reviewer` is the other agent (`claude`↔`codex`). Only `main` is stored.

**Harness framing.** The skill documents that the Claude Code session is always the outer
harness, so `roles.main=codex` designates *which agent runs the heavy work* (via `codex exec`
vs. in the Claude session), consumed by later slices — not which CLI the user launched.

**Docs + editor.** README `## Configuration` gains a `roles.main` entry beside `codex.*`.
`skills/ptp-config/SKILL.md` and `commands/config.md` add `roles.main` as a selectable
parameter with enum `claude|codex`, reusing the existing merge-write that preserves other keys.

**Default-preservation guard.** The spec names "default `claude` ⇒ identical to today" as a
testable requirement; no orchestrator/reviewer/implementer file is edited in this slice.

## Risks & edge cases

- **Silent behavior change at default** — mitigated: no orchestrator file touched; the
  default-preservation invariant is a named spec requirement.
- **Malformed config** (bad JSON, wrong type, out-of-enum) — resolves to `claude` without
  stopping, matching `codex.mode`'s posture.
- **Both files set the key** — project wins, mirroring existing precedence.
- **Premature consumption** — a later slice reading the contract before it ships is prevented
  by scoping: this slice forbids any consumer edits.
- **`main==reviewer` impossible** — reviewer is derived, so the state is unrepresentable.

## Impact

- Affected/added spec capabilities: new `agent-roles` capability (spec delta in this change);
  touches the `config` capability (new key) and references `codex-mode` without changing it.
- Backwards-compatibility: N/A — pre-production; default `claude` preserves all current
  behavior.
- Docs: README `## Configuration` updated. Telemetry/migration: none.

## Success criteria

- `roles.main` resolves per the layered/forgiving rule, default `claude` (checkable by
  reading the `ptp-agent-roles` skill's contract and the spec scenarios).
- `ptp-agent-roles` skill exists and is the sole documented source for main/reviewer naming.
- README documents `roles.main`; `/ptp:config` lists and safely writes it.
- No orchestrator/reviewer/implementer/apply/effort file is modified in this change.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0027_01_agent-role-config-foundation\brainstorm.md`
- Part of splitting "detect which model (Claude vs Codex) is running the initial ptp command,
  and swap main-agent/reviewer roles accordingly" into slices 0027_01_agent-role-config-foundation,
  0027_02_symmetric-reviewer-gate, 0027_03_symmetric-review-orchestrators,
  0027_04_main-implementer-either-cli, 0027_05_main-agent-autodetection. This slice (0027_01) is
  the foundation and depends on none of them.
