# Brainstorm — 0031_01_fast-mode-switch-contract

Autonomous brainstorm (run from `/ptp:plan-multiple` → `/ptp:plan`; no clarifying questions were asked —
assumptions are documented below).

## Request

> Add a "fast" switch to allow fast mode in opus sessions. If a ptp command (e.g. `/ptp:full` or any
> other ptp command) has the switch `fast:on` (e.g. `/ptp:full fast:on`), then run all the opus agents
> (when opus agents are created) in fast mode. The default mode if not mentioned is off (no fast mode).
> Update README.md and bump the plugin version.

This slice (`0031_01`) is the **first of two** in epic `0031`. It defines the switch contract and wires it
through the shared `skills/ptp-run-at-model/SKILL.md` spawn surface. Slice `0031_02` threads the same
switch through the workflow-backed `full` family (`workflows/ptp-full-apply.js` and friends), which does
**not** route through `ptp-run-at-model`.

## Context loaded

- `skills/ptp-run-at-model/SKILL.md` — the single source of truth for spawning ONE foreground Claude
  Agent-tool subagent at a caller-named `<model>.<effort>` target, with effort injected as a **prompt
  directive** (the Agent tool has no effort parameter). It already owns a structurally identical
  per-invocation opt-in token: the "Optional caller-side `model:` override token" section
  (`model:<model>.<effort>`, two-stage detect-then-validate, documented once, consumed by callers).
- `openspec/specs/run-at-model/spec.md` — the capability spec for that skill, including the requirement
  *"ptp-run-at-model accepts an optional caller-side model: override token"* (the pattern to mirror).
- `workflows/ptp-full-apply.js` — spawns `ptp:ptp-apply` / `ptp:ptp-review` directly via the workflow
  `agent()` API at `model: 'opus'`, with `effortDirective(effort)` injected into the prompt. Out of scope
  here (slice `0031_02`).
- README.md — Configuration section, Quick-reference card, and Version history table (each of `0028_01`,
  `0030_01`, `0030_02` shipped one version-history row plus a patch version bump).
- `openspec list` / `openspec list --specs` — no active changes; existing specs include `run-at-model`,
  so this is a **delta on an existing capability**, not a new one.

## Platform research (load-bearing)

From the Claude Code documentation (`https://code.claude.com/docs/en/fast-mode`, plus the sub-agents and
workflows references):

1. **Fast mode is session-scoped.** It is turned on by the interactive `/fast` Tab-toggle, by
   `"fastMode": true` in a settings file, or by `claude -p --settings '{"fastMode": true}'`.
   `"fastModePerSessionOptIn": true` makes each session start with it off; `CLAUDE_CODE_DISABLE_FAST_MODE=1`
   disables it outright.
2. **Fast mode is NOT a spawn parameter.** It is not an Agent-tool parameter, not an option of the
   workflow `agent()` API, and not a subagent frontmatter field. There is no way for ptp to hand a
   spawned agent "fast mode = on".
3. **Fast mode cannot be toggled programmatically mid-session.** `/fast` is an interactive toggle, and a
   settings-file write is read at session start — it would not affect the running session.
4. **Fast mode exists only on Opus 5 / Opus 4.8** — never on sonnet, haiku, or Codex. It is
   same-quality / lower-latency / higher-cost, and is **orthogonal** to effort level.
5. **Subagents run inside the session**, so a session that is already in fast mode is exactly what makes
   the opus agents ptp spawns fast.

Consequence: the honest maximum ptp can implement is a **declared, validated, verified-where-possible
switch** — parse it, validate it, check whatever machine-readable signal exists, tell the user precisely
how to make it true, thread the request into the spawn prompt as a paper trail, and never claim to have
enabled something it cannot enable.

## Options considered

### Option A — Fast mode as a ptp-invented "speed bias" prompt directive

Treat `fast:on` as ptp's own semantic: inject a "prefer speed over deliberation" directive into every
opus agent prompt (and/or silently lower the effort directive).

- What it changes: one new directive string next to `effortDirective`.
- Risk / blast radius: **high semantic risk.** Claude Code's fast mode keeps quality and lowers latency;
  lowering deliberation trades quality for speed. The two are documented as *different knobs*. A switch
  named `fast` that silently degrades reasoning would mislead every future reader and quietly collide
  with `effort`/`model:`.
- Effort: lowest. Reversibility: easy. Verdict: **rejected** — it implements a different feature than the
  one requested and lies about what it does.

### Option B — Declared switch + read-only preflight + non-blocking advisory + prompt paper trail (**recommended**)

`fast:on` / `fast:off` is a per-invocation token with the same two-stage detect-then-validate grammar the
`model:` token already uses, documented **once** in `ptp-run-at-model`, stripped in the caller's outer
session before that command's own argument grammar. On `fast:on` the outer session runs a cheap read-only
**fast-mode preflight** over the layered Claude Code settings files plus `CLAUDE_CODE_DISABLE_FAST_MODE`,
then either confirms fast mode is enabled (and notes the spawned opus agent inherits it) or emits a
**non-blocking advisory** naming the exact remediation, and proceeds either way. The spawn prompt carries
a one-line fast-mode note as a paper trail.

- What it changes: one new documented section in `ptp-run-at-model` + its spec delta, one README section,
  one version-history row, a version bump.
- Risk / blast radius: **very low.** Absent token = byte-identical behavior. Nothing persists, no settings
  file is written, no existing flow changes.
- Effort: small (documentation surface). Reversibility: trivial (delete the section).
- Honesty: the one design that neither over-promises nor silently swallows the request.
- Verdict: **recommended.**

### Option C — Hard gate: `fast:on` refuses unless fast mode is provably enabled

Same as B, but an unverifiable preflight STOPs the command with a `needs-human-action` state.

- Risk: **false negatives are guaranteed.** An interactive `/fast` toggle leaves **no file trace**, so a
  user who correctly toggled fast mode would be blocked from running any ptp command with `fast:on`. That
  inverts the point of the switch and makes the feature hostile.
- Also considered and rejected: having ptp **write** `"fastMode": true` into the user's settings file to
  force the state. That mutates user-global Claude Code configuration as a side effect of a ptp command,
  persists beyond the invocation (the token is explicitly per-invocation), has real billing consequences
  (fast mode draws on usage credits), and still would not affect the running session.
- Verdict: **rejected** (both variants).

## Recommendation

**Option B.** It mirrors the proven `model:`-token precedent exactly (same file, same grammar shape, same
"documented once, referenced not restated" rule, same per-invocation no-persistence rule), it is the only
option that stays truthful about a platform capability ptp cannot set per spawn, and it leaves the default
path untouched.

## Assumptions (documented, autonomous mode)

- **A1.** "fast mode" means Claude Code's `/fast` feature, not a ptp-invented speed bias.
- **A2.** Because no per-spawn knob exists, "honoring" the switch means verify + announce + record; ptp
  must never claim to have enabled fast mode.
- **A3.** The advisory path is **non-blocking** (proceed with a precise remediation notice) because an
  interactive `/fast` toggle is undetectable from files, so refusing would block already-correct sessions.
- **A4.** The switch is **generic** to every command that references `ptp-run-at-model` and accepts
  free-text/selector arguments — stated once as a caller obligation rather than by editing ~40 command
  files or enumerating them. The narrower opt-in list of the existing `model:` section is left as-is.
- **A5.** No new ptp config key. The only persisted fast-mode state is Claude Code's own `fastMode`
  setting, owned by Claude Code and never written by ptp.
- **A6.** Version bump is one patch: `0.2.2` → `0.2.3` (with `marketplace.json` kept equal to
  `plugin.json`, per the repo's established two-file bump).
- **A7.** Non-opus targets and `main=codex` are **documented no-ops** rather than errors, so a `fast:on`
  token in a sonnet-targeted or Codex-main invocation is never silently ignored and never fatal.
