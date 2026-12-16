# Brainstorm — 0076_05_full-apply-codex-parity

## Decision

Bring `workflows/ptp-full-apply.js`'s per-story dispatch under the epic-0076 Codex
resolution contract **under `roles.main=codex` only**, mirroring the mechanism the
existing Claude per-story dispatch already uses:

- The **launcher** (`skills/ptp-full-apply/SKILL.md`, and `skills/ptp-full/SKILL.md`
  Phase B) resolves each story's Codex **apply** target and Codex **review** target and
  passes them as new optional per-story `args.stories` fields — exactly as it already
  reads each story's Claude `effort.md` line and passes `{model, effort, reviewModel,
  reviewEffort}`. It does **not** restate the resolution algorithm; it consumes the same
  contract `ptp-run-at-model`'s `main==codex` branch applies for `/ptp:apply`.
- The **workflow** reads those optional fields with the same strict/forgiving convention
  it already uses for `reviewModel`/`reviewEffort`, and injects the resolved Codex target
  into the apply prompt and the review prompt (and the escalated re-spawn, via
  `reviewPromptLines()`). Absent the fields, prompts are **byte-identical** to today.
- The **agents** (`agents/ptp-apply.md`, `agents/ptp-review.md`) gain one input: an
  optional prompt-supplied Codex dispatch target. Under `roles.main=codex` they use it in
  place of re-resolving flat `codex.model`/`codex.reasoningEffort`; absent it (a resume or
  legacy launch) they fall back to today's flat resolution.

**Per-story resolution rule (consumed by reference, not restated):**
- Codex **apply** target = the story's own Codex `effort.md` line (0076_03) preferred,
  else the fallback `ptp-run-at-model`'s `main==codex` branch applies to `/ptp:apply`
  (0076_02: its tier default, else flat `codex.model`/`codex.reasoningEffort`).
- Codex **review** target = the **judgment** tier default (0076_01), else flat
  `codex.model`/`codex.reasoningEffort` — mirroring how the Claude review runs at the
  judgment (`opus.high`) tier.

## Why the review target is a tier default, not a floored effort.md line

The Claude review target is the apply target *floored* at `sonnet`/`high` over the ladder
`haiku < sonnet < opus`. Codex model values are **free-form strings with no CLI-enforced
enum** (verified in the parent epic against `codex-cli 0.154.0`), so there is no ordering
to floor against. The judgment tier default (0076_01) is the structural replacement for
the floor: it names the model the reviewer should run at directly, the same role the
`opus.high` floor plays for Claude.

## Why the agent files must change (proof)

`agents/ptp-apply.md` (lines 98-109) resolves `codex.model`/`codex.reasoningEffort` per
`ptp-codex-mode` and builds `codex exec -s workspace-write [ -m … ] [ -c
model_reasoning_effort=… ]` from those flat keys. `agents/ptp-review.md` assembles its
read-only Codex review and its write-capable fix shell-out the same way. The Codex model
is **not** the `agent()` `model` parameter (that is the Claude enum for the harness
subagent) — it is chosen inside the agent's shell-out. So a resolved Codex target cannot
be delivered by changing the `agent()` call; it must arrive in the prompt and the agent
must prefer it. This is the same input pattern the agents already use for `effort level`
and `workspace root`.

## Alternatives considered

1. **Agent re-implements tier + effort.md resolution itself.** Rejected: duplicates
   `ptp-run-at-model`'s `main==codex` logic in a second place → the exact drift this slice
   exists to prevent.
2. **Launcher calls `ptp-run-at-model` per story.** Rejected: the `full` family
   deliberately does not use that skill (it runs its work in workflow agents), and one
   `ptp-run-at-model` invocation is one foreground main run — it cannot be looped per story
   inside a workflow. The launcher instead *consumes the same contract by reference*.
3. **Workflow resolves the target itself.** Impossible: the workflow sandbox has no file
   or config access (documented in the script) — which is exactly why the Claude line is
   resolved in the launcher today.

## Why this does NOT depend on 0076_04 (override token)

The `full`/`full-apply` family does not pass through `ptp-run-at-model`'s per-invocation
override-token parsing at all — it resolves per-story from each story's own `effort.md`,
never from a command-line token — so it does not inherit the new `codex-model:` token.
This parallels the current code: the existing Claude-only `model:` token and the `fast:`
token are likewise not consumed by the workflow's per-story dispatch (the `fast:` gap is
explicitly documented in `ptp-run-at-model` § Scope as slice `0031_02`'s concern).

## Assumptions

- 0076_01 defines two Codex tier keys (mechanical/judgment, each a Codex model string +
  effort word) under `ptp-codex-mode` ownership.
- 0076_02 makes `ptp-run-at-model`'s `main==codex` branch resolve model/effort by
  command-tier classification, falling back to flat `codex.model`/`codex.reasoningEffort`
  when unconfigured. This slice's launcher consumes that resolution by reference for the
  apply target's fallback and the review target's judgment tier.
- 0076_03 makes `commands/effort.md` write a `{codex-model}.{codex-effort}` line into each
  change's `effort.md` and makes the `main==codex` branch prefer it. This slice reads that
  line **using 0076_03's own location and parse rule** — it defines no format of its own
  (Codex model strings contain dots and dashes, so the parse is 0076_03's to own).
- Sibling files do not exist on disk yet (concurrent fan-out); the design is written to
  consume the contracts by reference, so it validates independently.

## Scope fence (OUT)

No change to: the `workspace-write` sandbox rules, the shell-out-vs-Agent-nesting
mechanics, the "effort is a soft hint" semantics, `ptp-codex-mode`'s mode/probe/skip logic
or the mode-skip terminal-state gate-success contract, or the review-loop convergence /
escalation logic. Only *which* model/effort a story's apply/review agents dispatch at.
Under `roles.main=claude` the run is byte-identical to today.
