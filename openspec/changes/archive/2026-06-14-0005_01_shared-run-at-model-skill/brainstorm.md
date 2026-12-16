# Brainstorm — 0005_01 shared run-at-model skill

> Autonomous brainstorm (run from `/ptp:plan-multiple` → `/ptp:plan`). No clarifying
> questions were asked; assumptions are documented inline.

## Problem

Today, ptp commands run their work in **whatever model/effort the session happens to be
set to**. The only guard is the `ptp-model-effort-check` skill, wired into the five
ship/archive/master commands (`archive`, `archive-force`, `deploy`, `merge-to-master`,
`master`). That skill is **soft**: it reads the session model/effort, and when they differ
from the recommended baseline it *asks the user to switch* (`/model …`, `/effort …`) and
re-run. It cannot itself change the model — there is no tool to set the session model — so
the best it can do is interrupt with a question.

The user wants the opposite posture: **deterministic model+effort per command, with no
question**. A command should *run its work at the right model automatically*, regardless of
the session model.

## Key technical constraints (from investigation)

1. **Only a sub-context can run at a different model.** `/model` and `/effort` are
   user-driven; a command body cannot programmatically switch the session model. The single
   mechanism that runs work at a chosen model is spawning a sub-context with a `model`
   override — either the **Agent tool** (one subagent) or the **Workflow tool** (multi-agent,
   background).
2. **Effort is not a real sub-context parameter.** Neither `Agent` nor a workflow `agent()`
   call accepts an effort level. The established ptp convention (`workflows/ptp-full-run.js`)
   injects effort as a **prompt directive** — a deliberation instruction mapped from the
   effort token. We mirror that.
3. **One-level nesting.** A subagent generally cannot launch a Workflow or fan out to more
   subagents. So the *outer* session must do anything that needs the Workflow tool (notably
   the `ptp-branch-prep` workflow that `ptp-branch-guard` uses) **before** spawning the
   subagent. Inside the subagent, the branch guard then no-ops (HEAD is already on the
   feature branch).

## Decisions (locked with the user before planning)

- **Mechanism: single foreground subagent via the Agent tool** at the target model, effort
  as a prompt directive, the session waits and relays the result. (Not a background
  Workflow — these are single, linear command runs, and foreground relay preserves the
  ability to surface interactive stops back to the session.)
- **Deploy's human-PR-approval stop is relayed**: the subagent returns a structured
  "needs human action" terminal state; the session surfaces it; the user continues via
  `/ptp:deploy-pr-approved` (the actual deploy wiring is slice 0005_02 — this slice only
  makes the relay contract general enough to carry it).

## Approach for this slice

Create one **shared skill** — proposed name `ptp-run-at-model` — that owns the
spawn-and-relay contract, exactly the "single source of truth" pattern already used by
`ptp-branch-guard` (branch safety) and `ptp-codex-mode` (the Codex gate). Each targeted
command will say "run this command's work via `ptp-run-at-model` at `<model>.<effort>`"
instead of restating the spawn logic.

The skill defines:
- the **outer-first ordering**: cheap abort-preconditions, then `ptp-branch-guard`, then
  spawn — never spawn before the branch is cut;
- the **Agent-tool spawn** with the `model` override the caller names;
- **effort as a prompt directive** (mirror the `effortDirective` mapping in
  `workflows/ptp-full-run.js`: `xhigh`/`high`/`medium`/`low` → deliberation instruction);
- the **target source**: the caller supplies the target (`sonnet.medium`, `opus.high`, or
  "read from `effort.md`"); the skill does not hardcode per-command targets;
- a **result-relay contract**: the subagent returns its final result, including any
  structured "needs human action" terminal state, which the session surfaces verbatim;
- a **nesting caveat**: commands whose internal flow itself spawns subagents/workflows need
  care — forward-reference the deploy trio handling in 0005_02.

Then adopt it in the three **safe** sonnet.medium commands — `archive`, `archive-force`,
`master` — replacing their `ptp-model-effort-check` invocation. `ptp-model-effort-check`
**stays in place** this slice (still referenced by `deploy`/`merge-to-master`); it is
removed in 0005_02 when its last consumers migrate.

## Alternatives considered

1. **Keep `ptp-model-effort-check` but make it auto-switch instead of ask.** Rejected:
   there is no tool to change the session model, so "auto-switch" is impossible in-session.
   The only way to *run* at another model is a sub-context. This is the root reason the
   whole change exists.
2. **Background Workflow per command (the user's literal "open a workflow").** Rejected for
   single linear commands: a Workflow is for deterministic multi-agent orchestration; it
   runs in the background (non-interactive, can't relay an approval stop cleanly) and hits
   the one-level nesting limit for commands that already orchestrate. A single foreground
   Agent is lighter and relays results. (Workflows remain correct for the `full*` family,
   which is explicitly out of scope.)
3. **Inline per-command spawn logic (no shared skill).** Rejected: it would duplicate the
   spawn/relay/branch-ordering rules across ~18 commands and drift, exactly the problem
   `ptp-branch-guard` and `ptp-codex-mode` were created to avoid.

## Assumptions

- **A1.** Skill name `ptp-run-at-model`; spec capability `run-at-model`.
- **A2.** Each slice bumps the patch version in **both** `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json`; this slice 0.1.8 → 0.1.9.
- **A3.** `master`'s wrapped work is the `ptp-master` skill run; the branch-guard exemption
  for `/ptp:master` is unchanged (it still deliberately lands on master). The wrap only
  changes *which model* runs that work.
- **A4.** The shared skill is model/effort-agnostic about the *value* — callers pass the
  target. Validation that the target is well-formed is the caller's concern.
- **A5.** Read-only commands (none in this slice) would skip the branch guard but still use
  the spawn-at-model wrapper; the skill states the branch guard is run "when the command is
  write-capable," deferring the per-command decision to `ptp-branch-guard`.

## Risks

- A subagent that itself needs the Agent/Workflow tools would break (nesting). For this
  slice's three commands the wrapped work is inline skill/CLI work (archive = OpenSpec CLI,
  master = git), so no nesting risk. The general caveat is documented for later slices.
- The relay must preserve the subagent's STOP semantics (e.g. an archive gate refusal must
  surface as a refusal, not be swallowed). The relay contract states the session surfaces
  the subagent's terminal state verbatim.
