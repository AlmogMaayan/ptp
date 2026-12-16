# Brainstorm — 0027_05_main-agent-autodetection

## Context / problem

The user's original request was "ptp will detect autonomously which model is running the initial
command, and act accordingly." Slices 0027_01–0027_04 built the machinery to *act* on a chosen main
agent (config key + role resolution + symmetric reviewer + symmetric implementer). This slice
tackles the **detection/default** half.

## The honest constraint (the heart of this slice)

Every `/ptp:*` command is a **Claude Code slash command**. Codex cannot invoke a Claude Code slash
command, so whenever a ptp command runs, the CLI that launched it is **always Claude Code**. There
is therefore **no reliable runtime signal that "Codex is driving the initial command"** — the
premise of literal auto-detection does not exist in the plugin architecture. The Claude Code
session is always the outer harness; "Codex as main agent" means the harness shells work out to
`codex exec` (0027_04), not that Codex launched the session.

Consequences for this slice:
- Genuine CLI-driver auto-detection is **impossible** here. We must say so, not fake it.
- The explicit `roles.main` config key (0027_01) stays the **authoritative** control.
- The most this slice can honestly add is a **best-effort DEFAULT** for `roles.main` when the key
  is unset — from an *opt-in* signal the user themselves provides (an env var), never an invented
  signal. If no signal is present, fall back to `claude` (so the default is unchanged and every
  existing flow is preserved).

## Design (chosen)

Extend `ptp-agent-roles` (0027_01) resolution with a **detection step that runs ONLY when
`roles.main` is unset in both config layers**:

Precedence (highest → lowest):
1. **`roles.main` project config** (`<repo>/.claude/ptp/config.json`)
2. **`roles.main` global config** (`~/.claude/ptp/config.json`)
3. **Detection heuristic** (only if 1 & 2 are unset): an **opt-in env var** `PTP_MAIN_AGENT` ∈
   {`claude`, `codex`} (and/or any genuinely available session-provided signal, if one exists —
   honestly, none is known today, so the env var is the concrete mechanism). Invalid/absent → next.
4. **Ultimate fallback: `claude`.**

So the explicit config always overrides detection; detection only fills an unset key; and with no
config and no env var, the result is `claude` — byte-identical to today.

The env var is honestly a *user-supplied opt-in default*, not "auto-detection of the driving CLI."
The skill and README must say plainly: true CLI-driver detection is impossible in a Claude Code
plugin (Claude Code is always the harness); `PTP_MAIN_AGENT` is a convenience default for users who
run ptp predominantly in a Codex-main workflow; **for deterministic behavior, set `roles.main`
explicitly via `/ptp:config`.**

## Assumptions (documented)

- **Env var name:** `PTP_MAIN_AGENT`, values `claude|codex`, any other value ignored (→ fallback).
  Chosen as an obvious, namespaced opt-in.
- **No fake signals.** We do NOT probe "is codex on PATH?" as a *main-agent* signal — codex being
  installed says nothing about whether the user wants it as main (it is already the reviewer by
  default). We do NOT inspect process ancestry or invent a "driver" signal. The only detection
  input is the explicit opt-in env var (plus a documented hook for a real session signal should one
  ever exist).
- **Default stays claude.** With no config and no env var, resolution yields `claude`; every
  existing flow is preserved. This is the same default-preservation invariant as 0027_01.
- **This slice edits only `ptp-agent-roles` + README** (docs). It does not touch orchestrators or
  the implementer path; it only changes how an *unset* `roles.main` is defaulted.

## Options considered

### A. Opt-in env var fills an unset roles.main; ultimate fallback claude (CHOSEN)
Honest, minimal, deterministic-on-demand. Pro: gives users a way to default to Codex-main without
editing config per repo, without pretending to detect the driver. Con: it is not "true" detection —
but true detection is impossible, and the docs say so.

### B. Probe `codex --version` on PATH and default main=codex if present
Rejected: codex-on-PATH is already the reviewer-present signal; using it to flip the MAIN agent
would silently change behavior for every existing user who has codex installed (they have it for
reviews!). This would violate default-preservation and surprise users. Explicitly rejected.

### C. Inspect environment/process ancestry to guess the "driver"
Rejected: unreliable, platform-specific, and conceptually wrong — the driver is always Claude Code.
Inventing a signal here would be dishonest.

### D. Do nothing; require explicit config always
Viable and safe, but leaves the user's "detect autonomously" request wholly unaddressed. The env
var (A) is the honest middle: an opt-in default with a documented, truthful explanation of why full
auto-detection is impossible.

## Risks

- **Users expect magic auto-detection.** Mitigation: document plainly and repeatedly that this is
  best-effort/opt-in and why true detection is impossible; point to `/ptp:config` for determinism.
- **Env var accidentally set to codex breaks a Claude user's flow.** Mitigation: config overrides
  env var, so setting `roles.main=claude` explicitly is an escape hatch; invalid env values fall
  back to claude; the precedence is documented.
- **Scope creep into a fake signal.** Mitigation: the spec forbids PATH-probe-as-main-signal and
  process-ancestry guessing; the only input is the opt-in env var.
- **Default drift.** Mitigation: no config + no env var ⇒ claude; named requirement.

## Success criteria

- `ptp-agent-roles` resolves `roles.main` with precedence: project config > global config >
  `PTP_MAIN_AGENT` env var (opt-in) > `claude` fallback.
- Detection runs only when both config layers leave `roles.main` unset.
- No config and no env var ⇒ `claude` (every existing flow preserved).
- Skill + README document honestly that true CLI-driver detection is impossible here, that this is
  a best-effort opt-in default, and that `/ptp:config` sets deterministic behavior.
- No fake signal (no codex-on-PATH-as-main heuristic, no process-ancestry guessing).
