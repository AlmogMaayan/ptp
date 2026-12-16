# Proposal — 0027_04_main-implementer-either-cli

## Why

ptp's main planning/implementation path (`ptp-run-at-model`, apply, effort) assumes Claude
implements — it spawns a Claude Agent-tool subagent — so Codex cannot be the main implementer;
generalizing this path to shell out to a write-capable `codex exec` when `roles.main=codex`
delivers the other half of role-swap while keeping the default byte-identical.

## What Changes

- Generalize `skills/ptp-run-at-model/SKILL.md` to resolve the main agent (via `ptp-agent-roles`)
  and run the main work either by spawning the Claude Agent-tool subagent (today, `main=claude`)
  or by shelling out to a **write-capable `codex exec`** (`main=codex`).
- Map effort/model for the Codex direction to `codex.reasoningEffort` / `codex.model` (reusing the
  resolution owned by `ptp-codex-mode`) instead of the Claude effort prompt-directive + Agent
  `model` param — **no new config keys**.
- Generalize `/ptp:apply` (`commands/apply.md`, and `skills/openspec-apply-change` where it
  hardcodes Claude-as-implementer) so implementation can be performed by Codex, and `/ptp:effort`
  (`commands/effort.md`) so its model recommendation acknowledges the main agent may be Codex.
- Document four honest constraints: (1) the Claude Code session remains the outer harness
  (`main=codex` = shell-out, not a Codex-launched session); (2) the main implementer uses a
  **write-capable** sandbox (`workspace-write`), materially different from the read-only reviewer,
  with its safety implications stated; (3) a `codex exec` main run is a shell-out, not an
  Agent-tool nesting level (sidesteps the Agent nesting limit, introduces its own); (4) effort is a
  soft hint in both directions — for Claude the prompt directive, for Codex the explicit
  `codex.reasoningEffort` runtime setting plus an optional soft prompt hint — that never
  hard-guarantees the model's deliberation.
- **No** changes to the review orchestrators (0027_03), the reviewer-gate read-only mechanics
  (`ptp-codex-mode` keeps owning them), config keys/`ptp-agent-roles` (0027_01), or auto-detection
  (0027_05).

## Context

`skills/ptp-run-at-model/SKILL.md` owns the contract for running a command's main work at a chosen
`{model}.{effort}`: it spawns ONE foreground Claude Agent-tool subagent, injecting effort as a
prompt directive (mirroring `workflows/ptp-full-run.js`'s `effortDirective`). `/ptp:apply` reads
`effort.md` line 1 and runs the implementation through that skill; `/ptp:effort` recommends a
`{model}.{effort}` using a Claude model vocabulary (haiku/sonnet/opus). All assume Claude
implements.

Slice 0027_02 generalized the reviewer gate and 0027_03 the review orchestration. This slice
generalizes the **main implementer**. The key architectural truth (from the epic): the Claude Code
session is always the outer harness, so `roles.main=codex` means the harness shells out to
`codex exec` for the heavy work and control returns to the session. Because the main implementer
must write files, it needs a **write-capable** `codex exec` (`workspace-write`) — a distinct call
site from the reviewer's `-s read-only`, which `ptp-codex-mode` forbids loosening. So the
write-capable invocation is a NEW call site owned by `ptp-run-at-model`, while `ptp-codex-mode`
keeps owning the read-only reviewer mechanics and the `codex.model`/`codex.reasoningEffort`
resolution this slice reuses.

## Goals

- With `roles.main=claude`, the default-path behavior and output of `ptp-run-at-model`, `/ptp:apply`,
  and `/ptp:effort` are byte-identical to today (Claude Agent-tool subagent path, Claude effort
  directive, Claude model vocabulary); the files gain only the additive `main=codex` branch — the
  `main=claude` path itself is unchanged.
- With `roles.main=codex`, `ptp-run-at-model` runs the main work via a write-capable `codex exec`
  shell-out with model/effort from `codex.model`/`codex.reasoningEffort`.
- `/ptp:apply` performs implementation via Codex when it is the main agent; `/ptp:effort`
  acknowledges the active main agent in its recommendation.
- The four honest constraints are documented in `ptp-run-at-model`.
- No new config keys are added; the Codex model/effort come from `ptp-codex-mode`'s resolution.

## Non-goals

- Changing the review orchestrators or reviewer gate (0027_02/03).
- Loosening the reviewer's read-only sandbox (`ptp-codex-mode` keeps `-s read-only`).
- Inventing a second Codex-native `effort.md` machine format (deferred; the Claude format stays,
  and Codex model/effort resolve from `codex.*`).
- Auto-detecting the driving CLI / choosing the default main agent (0027_05).

## Alternatives considered

- **New separate skill `ptp-run-codex-main`.** Splits the single-source-of-truth "run main work at
  a target" contract into two and forces every caller to branch. Higher blast radius, worse
  cohesion. Rejected — the branch belongs *inside* `ptp-run-at-model`.
- **Reuse `ptp-codex-mode`'s read-only invocation for main work.** A read-only sandbox cannot write
  files, and loosening the reviewer sandbox would violate `ptp-codex-mode`'s explicit "never loosen
  the sandbox" rule. Rejected on correctness and safety.
- **Chosen: a role branch inside `ptp-run-at-model` reusing `ptp-codex-mode`'s model/effort
  resolution.** Keeps one contract, default byte-identical, reuses existing Codex mechanics, at the
  cost of documenting a write-capable sandbox posture carefully.

## Design

**Role branch in `ptp-run-at-model`.** After resolving the target, the skill resolves the main
agent via `ptp-agent-roles`. `claude` → today's single foreground Claude Agent-tool subagent with
the effort prompt directive and the Agent `model` param. `codex` → shell out to a write-capable
`codex exec` (`--sandbox workspace-write` / `-s workspace-write`) `[-m <model>]
[-c model_reasoning_effort=<effort>]` with the work description piped as the prompt; `model` from
`codex.model`, `effort` from `codex.reasoningEffort` (both resolved by `ptp-codex-mode`), plus an
optional soft effort prompt hint. The caller-facing contract (target + work description → terminal result
relay: completed / refused / needs-human-action) is unchanged.

**Ownership boundary.** `ptp-codex-mode` keeps owning the read-only reviewer invocation and the
`codex.model`/`codex.reasoningEffort` resolution; `ptp-run-at-model` owns the *write-capable* main
invocation. The write-capable call site is explicitly NOT a relaxation of the reviewer's read-only
rule.

**apply/effort.** `/ptp:apply` runs its implementation through `ptp-run-at-model`, so it inherits
the branch automatically; its prompt (TDD discipline, task sequencing) becomes the Codex prompt
when `main=codex`. `/ptp:effort` notes the active main agent: for Claude, today's
haiku/sonnet/opus `{model}.{effort}` output is unchanged; for Codex, it notes the model comes from
`codex.model` and effort maps to the Codex reasoning-effort scale (the `effort.md` effort word
still informs the hint).

**Constraints documented** in `ptp-run-at-model`: harness-is-always-Claude; write-capable sandbox
posture + safety; shell-out-not-Agent-nesting; effort-is-soft-both-ways.

## Risks & edge cases

- **Write-capable sandbox safety** — a Codex main run can modify the working tree and run tools.
  Mitigated: the posture is documented and scoped to the main-implementer call site; the reviewer
  stays read-only; the branch guard still runs in the outer session before any main work.
- **Default drift** — mitigated: the `claude` branch is the unchanged Agent-subagent path; a named
  byte-identical requirement; apply/effort default output unchanged.
- **Nesting misunderstanding** — a `codex exec` run is a shell-out (Bash), not an Agent nesting
  level; documented. The shelled-out Codex cannot launch a Claude Workflow — stated.
- **Codex CLI missing when `main=codex`** — if `codex` is not on PATH while it is the main agent,
  the main run cannot proceed; `ptp-run-at-model` surfaces this via the `refused` /
  `needs-human-action` relay (install `codex` or set `roles.main=claude`), never a silent success.
- **Effort/model format confusion** — mitigated: keep the Claude `effort.md` format; resolve Codex
  model/effort from `codex.*`; defer a Codex-native format.

## Impact

- Affected spec capabilities: `run-at-model` (MODIFIED — main-agent branch + constraints);
  references `agent-roles` (0027_01) and `codex-mode` (0027_02, for the reused model/effort
  resolution). Touches `commands/apply.md`, `commands/effort.md`, and `skills/openspec-apply-change`
  (only where it hardcodes Claude-as-implementer).
- Backwards-compatibility: N/A — pre-production; default `roles.main=claude` keeps the whole
  main-implementer path byte-identical.
- Docs: `ptp-run-at-model` gains the constraints section; `/ptp:effort` notes the main agent. No
  new config keys. Migration: none.

## Success criteria

- `ptp-run-at-model` runs main work via the Claude Agent subagent when `main=claude` (byte-
  identical) and via a write-capable `codex exec` shell-out when `main=codex`.
- The four honest constraints are documented in `ptp-run-at-model`.
- `/ptp:apply` implements via Codex when it is the main agent; `/ptp:effort` acknowledges the
  active main agent; default (Claude) output/format is unchanged.
- No new config keys; Codex model/effort come from `ptp-codex-mode`'s existing resolution.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0027_04_main-implementer-either-cli\brainstorm.md`
- Part of splitting "detect which model (Claude vs Codex) is running the initial ptp command, and
  swap main-agent/reviewer roles accordingly" into slices 0027_01_agent-role-config-foundation,
  0027_02_symmetric-reviewer-gate, 0027_03_symmetric-review-orchestrators,
  0027_04_main-implementer-either-cli, 0027_05_main-agent-autodetection. This slice (0027_04)
  depends on 0027_01 (role resolution via `ptp-agent-roles`) and 0027_02 (the reused
  `codex.model`/`codex.reasoningEffort` mechanics owned by `ptp-codex-mode`).
