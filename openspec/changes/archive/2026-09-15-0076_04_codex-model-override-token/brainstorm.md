# Brainstorm — codex-model override token

## Problem

`ptp-run-at-model` has a per-invocation `model:<model>.<effort>` token.  It only selects among the
four Claude Agent-tool models and has no effect when `main=codex`.  A Codex main run has no equivalent
per-invocation override.  Its model and effort come only from `codex.model` / `codex.reasoningEffort`.
So a user who runs `main=codex` cannot pick a different Codex model or effort for one invocation the
way a Claude user can with `model:`.

## Chosen direction

Add a new parallel token `codex-model:<model>--<effort>` to `skills/ptp-run-at-model/SKILL.md`, in a
section beside the `model:` section.  It reuses the `model:`/`fast:` two-stage detect-then-validate and
refusal contract verbatim in shape.  The delimiter is a double dash.  The token body is split on the
**last** `--`.  Everything after it must be a Codex reasoning-effort word in `{minimal, low, medium,
high}`.  Everything before it is the free-form Codex model string.  Only the token matching the
resolved `main` takes effect: `model:` under `main=claude`, `codex-model:` under `main=codex`.  The
existing note "`model:` has no effect when `main=codex`" gets a symmetric sibling: "`codex-model:` has
no effect when `main=claude`".

## Approach-level alternatives weighed

- **Overload the existing `model:` token, made main-aware.**  Rejected.  Its enum is the four Claude
  models and its effort scale is `{low, medium, high, xhigh}`.  Codex models are free-form strings and
  Codex effort is `{minimal, low, medium, high}` with no `xhigh`.  One token cannot carry two disjoint
  grammars and enums without becoming ambiguous.
- **Single-dash or dot delimiter.**  Rejected.  Real Codex model names already use single dashes as a
  separator (`gpt-5-codex`, `o3-mini`) and dots (`gpt-5.1-codex`).  A single-dash or dot delimiter
  would be ambiguous against the model string itself.  A double dash is currently unambiguous because
  no known Codex model name contains one.
- **Split on the first `--` instead of the last.**  Rejected.  The effort word never contains `--`, so
  it is always the final segment.  Splitting on the last `--` always isolates the effort correctly and
  gives the model string the most freedom, even if a model name ever contained `--`.

## Assumptions

- Codex reasoning effort is `{minimal, low, medium, high}`, no `xhigh`.  This matches the parent epic's
  verified CLI evidence.
- Codex model is a free-form string with no CLI-enforced enum, so the token validates only the effort
  segment and requires a non-empty model segment.
- The double-dash delimiter is currently-safe-but-not-provably-permanent, accepted on today's evidence.
- A malformed `codex-model:` candidate refuses regardless of the resolved `main`, exactly as a
  malformed `model:` candidate refuses regardless of `main` today.  Only the *effect* is main-gated.
- Wiring each enumerated command file to recognize the token is out of scope.  This slice defines the
  contract in the skill, which is the single source of truth the callers reference.

Part of splitting `0075_01_codex-main-dispatch-parity` into slices.  This slice depends on -.
