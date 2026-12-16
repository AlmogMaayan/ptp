# Proposal — 0027_05_main-agent-autodetection

## Why

The user asked ptp to "detect autonomously which model is running the initial command," but every
`/ptp:*` command is a Claude Code slash command so the driving CLI is always Claude Code and true
detection is impossible; this slice honestly delivers the achievable part — a best-effort, opt-in
default for `roles.main` when it is unset — while keeping the explicit config authoritative and the
default `claude`.

## What Changes

- Extend the `ptp-agent-roles` resolution (0027_01) with a **detection step that runs only when
  `roles.main` is unset in both config layers**, filling the default from an **opt-in env var**
  `PTP_MAIN_AGENT` ∈ {`claude`, `codex`}.
- Specify precedence: project `roles.main` > global `roles.main` > `PTP_MAIN_AGENT` (opt-in) >
  ultimate fallback `claude`. Explicit config always overrides detection; detection only fills an
  unset key.
- Document honestly (in the skill and README) that genuine CLI-driver auto-detection is impossible
  in a Claude Code plugin (Claude Code is always the outer harness), that `PTP_MAIN_AGENT` is a
  best-effort opt-in default, and that users wanting deterministic behavior should set `roles.main`
  via `/ptp:config`.
- **No fake signals:** SHALL NOT use codex-on-PATH as a main-agent signal and SHALL NOT inspect
  process ancestry; absent an opt-in signal, fall back to `claude`.
- **No** changes to orchestrators (0027_03) or the implementer path (0027_04); this slice only
  changes how an *unset* `roles.main` is defaulted.

## Context

Slice 0027_01 added the `roles.main` config key (default `claude`) and the `ptp-agent-roles`
resolver; slices 0027_02–0027_04 made the reviewer gate, review orchestrators, and main implementer
act on the resolved main agent. What remains is the user's "detect autonomously" ask.

The honest architectural fact governing this slice: every `/ptp:*` command is a Claude Code slash
command, so the CLI that launched it is always Claude Code — Codex cannot invoke a Claude Code slash
command. There is no reliable runtime signal that "Codex is driving the initial command." The
Claude Code session is always the outer harness; "Codex as main" means the harness shells out
to `codex exec` (0027_04). Consequently, genuine CLI-driver detection is not possible, the explicit
`roles.main` config stays authoritative, and the most this slice can add is a best-effort **default**
for an unset key from an opt-in signal the user supplies — never an invented one.

## Goals

- `ptp-agent-roles` resolves `roles.main` with precedence project config > global config >
  `PTP_MAIN_AGENT` env var > `claude`.
- The detection step runs only when both config layers leave `roles.main` unset.
- With no config and no env var, the resolved main agent is `claude` (every existing flow
  preserved).
- The skill and README explain honestly why true detection is impossible, that this is a
  best-effort opt-in, and that `/ptp:config` gives deterministic behavior.
- No fake signal is used (no codex-on-PATH-as-main, no process-ancestry guessing).

## Non-goals

- Implementing real CLI-driver detection (impossible in this architecture).
- Probing `codex --version` to flip the main agent (that would silently change behavior for every
  user who has codex installed for reviews).
- Adding a new stored config key (detection defaults an *unset* `roles.main`; it stores nothing).
- Changing orchestrators or the implementer path (0027_03/0027_04).

## Alternatives considered

- **Probe `codex --version` on PATH and default `main=codex` if present.** Rejected: codex-on-PATH
  is already the *reviewer-present* signal; using it to flip the MAIN agent would silently change
  behavior for every existing user who installed codex for reviews — a default-preservation
  violation and a surprise. High blast radius, low reversibility.
- **Inspect environment/process ancestry to guess the driver.** Rejected: unreliable,
  platform-specific, and conceptually wrong (the driver is always Claude Code); inventing a signal
  would be dishonest.
- **Do nothing; require explicit config always.** Safe but leaves the user's request unaddressed.
  The opt-in env var is the honest middle ground — a user-supplied default with a truthful
  explanation — so it was chosen over doing nothing.

## Design

**Resolution precedence** (in `ptp-agent-roles`), highest to lowest:
1. `roles.main` in project config (`<repo>/.claude/ptp/config.json`).
2. `roles.main` in global config (`~/.claude/ptp/config.json`).
3. **Detection (only if 1 & 2 unset):** env var `PTP_MAIN_AGENT` ∈ {`claude`, `codex`}; any
   other/absent value falls through.
4. **Ultimate fallback:** `claude`.

The env var is explicitly a *user-supplied opt-in default*, not driver detection. The forgiving
reader posture from 0027_01 is preserved: nothing here throws or STOPs; an invalid env value simply
falls through to `claude`.

**Honest documentation.** The skill and the README `## Configuration` section state: true
CLI-driver detection is impossible in a Claude Code plugin (Claude Code is always the harness);
`PTP_MAIN_AGENT` is a best-effort convenience default for users who predominantly run a Codex-main
workflow; for deterministic behavior, set `roles.main` explicitly via `/ptp:config`.

**Extensibility hook.** The design notes that if a genuine session-provided "main agent" signal ever
becomes available, it could slot into precedence tier 3 alongside/above the env var — but none is
known today, so the env var is the only concrete detection input now.

## Risks & edge cases

- **Users expect magic auto-detection** — mitigated: documented plainly and repeatedly as
  best-effort/opt-in with the reason; `/ptp:config` pointed to for determinism.
- **Env var set to `codex` disrupts a Claude user** — mitigated: config overrides env var (explicit
  `roles.main=claude` is the escape hatch); invalid env values fall back to `claude`; precedence
  documented.
- **Both config layers set** — handled by 0027_01 precedence (project over global); detection does
  not run when either is set.
- **Empty/whitespace/wrong-case env value** — treated as absent → fall through to `claude`.
- **Scope creep into a fake signal** — the spec forbids PATH-probe-as-main and process-ancestry
  guessing.

## Impact

- Affected spec capability: `agent-roles` (MODIFIED — add the detection tier + precedence). Touches
  `skills/ptp-agent-roles/SKILL.md` and the README `## Configuration` section.
- Backwards-compatibility: N/A — pre-production; no config + no env var ⇒ `claude`, so every
  existing flow is preserved.
- Docs: README documents `PTP_MAIN_AGENT`, the precedence, and the honest limitation. Migration:
  none (no stored key).

## Success criteria

- `ptp-agent-roles` resolves with precedence project > global > `PTP_MAIN_AGENT` > `claude`, and the
  detection tier runs only when both config layers are unset.
- No config and no env var ⇒ `claude`.
- Skill + README document honestly that true detection is impossible here, that `PTP_MAIN_AGENT` is
  opt-in/best-effort, and that `/ptp:config` gives deterministic behavior.
- No fake signal is used.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0027_05_main-agent-autodetection\brainstorm.md`
- Part of splitting "detect which model (Claude vs Codex) is running the initial ptp command, and
  swap main-agent/reviewer roles accordingly" into slices 0027_01_agent-role-config-foundation,
  0027_02_symmetric-reviewer-gate, 0027_03_symmetric-review-orchestrators,
  0027_04_main-implementer-either-cli, 0027_05_main-agent-autodetection. This slice (0027_05)
  depends on 0027_01 (the `roles.main` key and `ptp-agent-roles` resolution it extends); it makes
  0027_03/0027_04 reachable by the opt-in default but does not require them to ship.
