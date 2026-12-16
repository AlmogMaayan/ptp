# Brainstorm — 0027_04_main-implementer-either-cli

## Context / problem

`skills/ptp-run-at-model/SKILL.md` is ptp's single source of truth for running a command's **main**
work at a deterministic model+effort. Today it spawns exactly ONE foreground **Claude Agent-tool**
subagent at the chosen model, injecting effort as a prompt directive
(mirroring `workflows/ptp-full-run.js`'s `effortDirective`). The apply/effort steps
(`commands/apply.md` + `skills/openspec-apply-change`, `commands/effort.md`) and `/ptp:plan`'s own
use of `ptp-run-at-model` all assume **Claude implements**.

Slice 0027_03 generalized the *review* path to run either agent. This slice (0027_04) generalizes
the **main implementer** path: when `roles.main=codex`, the heavy planning/implementation work is
delegated to a **write-capable `codex exec`** invocation instead of a Claude Agent-tool subagent.
Default (`roles.main=claude`) stays byte-identical.

## The honest architecture (must be surfaced)

1. **The Claude Code session is always the outer harness.** `main=codex` does NOT mean the user
   launched Codex — they launched a Claude Code `/ptp:*` command. It means the harness *shells
   out* to `codex exec` for the heavy work, then control returns to the Claude session (which then
   runs the review phase per 0027_03, etc.). This is the exact mirror of today (Claude works
   in-session; Codex reviews via shell-out).
2. **Write-capable vs read-only sandbox.** The reviewer `codex exec` that `ptp-codex-mode` owns is
   `-s read-only`. A *main implementer* Codex must WRITE files, so it needs a write-capable
   sandbox (`--sandbox workspace-write` / `-s workspace-write`). This is a materially different,
   more powerful posture and its safety implications (Codex can modify the working tree, run tools)
   must be stated. `ptp-codex-mode` explicitly forbids loosening the reviewer sandbox — so the
   write-capable invocation is a NEW, separate call site that `ptp-run-at-model` owns, not a
   relaxation of the reviewer rule. `ptp-codex-mode` keeps owning the read-only reviewer mechanics
   and the model/effort resolution; `ptp-run-at-model` owns the write-capable main invocation.
3. **Nesting.** `ptp-run-at-model`'s nesting caveat says a wrapped command whose work itself spawns
   an Agent/Workflow cannot double-nest. A `codex exec` main run is a **shell-out** (a Bash
   invocation), not a Claude Agent-tool nesting level — so it sidesteps the Agent nesting limit.
   But it introduces its own consideration: the shelled-out Codex cannot itself launch a Claude
   Workflow, and long-running writes happen outside the Agent tree. State this honestly.
4. **Effort is a soft hint both ways.** For Claude, effort is the prompt directive (today). For
   Codex, effort maps to `model_reasoning_effort` (reuse `codex.reasoningEffort` resolution) and/or
   a prompt directive — still a soft hint, same limitation `ptp-full-run` accepts.

## Mapping

| roles.main | ptp-run-at-model runs main work by… | effort | model |
|------------|--------------------------------------|--------|-------|
| `claude` (default) | spawn ONE foreground Claude Agent-tool subagent (today) | prompt directive | Agent `model` param |
| `codex` | shell out to a WRITE-capable `codex exec` (workspace-write) | `codex.reasoningEffort` (+ soft prompt hint) | `codex.model` |

The **contract** stays the same: caller passes a target + a work description; the skill runs the
work at that target and relays a terminal result (completed / refused / needs-human-action).

## apply / effort generalization

- **`/ptp:apply`** (`commands/apply.md` + `skills/openspec-apply-change`): today it reads
  `effort.md` line 1 and runs the implementation in a Claude Agent subagent via `ptp-run-at-model`.
  Generalize so that when `roles.main=codex`, the implementation is performed by the write-capable
  Codex main run. The TDD discipline / task-sequencing instructions become the Codex prompt.
- **`/ptp:effort`** (`commands/effort.md`): its model recommendation and the `effort.md` first-line
  `{model}.{effort}` format assume a Claude model vocabulary (haiku/sonnet/opus). When
  `roles.main=codex`, the "model" dial is a Codex model (`codex.model`), and effort maps to Codex
  reasoning effort. Acknowledge the main agent may be Codex: the recommendation should note the
  active main agent and that, for Codex, the model comes from `codex.model` and effort from the
  Codex reasoning-effort scale. Keep the default (Claude) output format identical.

  Assumption: keep `effort.md`'s machine format (`{model}.{effort}` line 1) unchanged for the
  Claude default. For `roles.main=codex`, `ptp-run-at-model` resolves the Codex model/effort from
  `codex.model`/`codex.reasoningEffort` (owned by `ptp-codex-mode`) rather than from `effort.md`'s
  Claude-model token — `effort.md`'s effort word can still inform the reasoning-effort hint. This
  avoids inventing a second machine format now; a fuller Codex-native effort.md can be a later
  refinement (out of scope).

## Assumptions (documented)

- Reuse `codex.model` / `codex.reasoningEffort` resolution from `ptp-codex-mode` for the Codex
  main run's model/effort — no new config keys.
- Write-capable Codex invocation is `codex exec --sandbox workspace-write` (or `-s
  workspace-write`) `[-m <model>] [-c model_reasoning_effort=<effort>]` with the prompt piped in;
  it is a distinct call site owned by `ptp-run-at-model`, NOT a relaxation of `ptp-codex-mode`'s
  read-only reviewer rule. The exact flag spelling is confirmed against the installed `codex` CLI
  during apply.
- The branch guard, abort-preconditions, and result-relay contract of `ptp-run-at-model` are
  unchanged; only the "how the main work is executed" branch is added.
- Default `roles.main=claude` ⇒ `ptp-run-at-model`, apply, and effort are byte-identical to today.

## Options considered

### A. Add a role branch inside ptp-run-at-model; reuse ptp-codex-mode's model/effort resolution (CHOSEN)
`ptp-run-at-model` gains a "resolve main agent; if claude → Agent subagent (today); if codex →
write-capable codex exec shell-out" branch. Pro: single source of truth for "run main work at a
target" stays intact; default byte-identical; reuses existing Codex model/effort mechanics. Con:
introduces a write-capable sandbox posture that must be documented carefully.

### B. New separate skill `ptp-run-codex-main`
A parallel skill for the Codex direction. Rejected: splits the single-source-of-truth "run main
work at a target" contract into two, and every caller would need to branch. `ptp-run-at-model`
should stay the one contract; the branch belongs inside it.

### C. Reuse ptp-codex-mode's read-only invocation for main work
Rejected: the main implementer must write files; a read-only sandbox cannot. And loosening the
reviewer sandbox would violate `ptp-codex-mode`'s explicit "never loosen the sandbox" rule.

## Chosen design (summary)

1. `ptp-run-at-model` resolves the main agent (via `ptp-agent-roles`); `claude` → today's Agent
   subagent; `codex` → a write-capable `codex exec` shell-out with model/effort from
   `codex.model`/`codex.reasoningEffort`.
2. Document the four honest constraints (harness-is-Claude, write-capable sandbox posture,
   shell-out-not-nesting, effort-is-soft).
3. Generalize `/ptp:apply` and `/ptp:effort` to acknowledge a possibly-Codex main agent, keeping
   the Claude default byte-identical.
4. Reuse `ptp-codex-mode`'s model/effort resolution; add no config keys; write-capable invocation
   is a new call site owned by `ptp-run-at-model`.

## Risks

- **Sandbox safety** — a write-capable Codex modifies the working tree. Mitigation: document the
  posture explicitly; scope it to the main-implementer call site; keep the reviewer read-only.
- **Default drift** — mitigation: named byte-identical requirement; the `claude` branch is the
  unchanged Agent-subagent path.
- **Effort/model format confusion** — mitigation: keep `effort.md`'s Claude format for the
  default; for Codex, resolve model/effort from `codex.*`, documented; defer a Codex-native
  effort.md format.
- **Nesting misunderstanding** — mitigation: state clearly a codex-exec run is a shell-out, not an
  Agent nesting level.

## Success criteria

- `ptp-run-at-model` runs main work via the Claude Agent subagent when `main=claude` (byte-
  identical) and via a write-capable `codex exec` shell-out when `main=codex`.
- The four constraints are documented.
- `/ptp:apply` and `/ptp:effort` acknowledge a possibly-Codex main agent; default output unchanged.
- No new config keys; Codex model/effort come from `ptp-codex-mode`'s existing resolution.
