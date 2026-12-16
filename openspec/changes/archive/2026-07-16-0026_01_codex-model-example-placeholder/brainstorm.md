# Brainstorm — 0026_01 codex config example uses a real-looking fictional model id

> Autonomous brainstorm (run from `/ptp:plan`, no human clarifying questions).
> Source problem: `openspec/changes/0026_01_codex-model-example-placeholder/analysis.md`.

## Problem framing

The README **Configuration** section shows an example ptp config JSON block (`README.md:133-141`)
whose `codex.model` value is `"gpt-5.6"` — a plausible-but-fictional model id introduced in commit
`406d678` purely to illustrate JSON shape. A user copied that block verbatim into their real
`~/.claude/ptp/config.json`; ptp forwarded `-m gpt-5.6` to `codex exec`, which the user's ChatGPT-plan
Codex CLI rejected ("not supported when using Codex with a ChatGPT account") and silently fell back
from to its default model. No ptp code misbehaved — `codex.model` is intentionally forwarded without
an allow-list (valid ids vary by account/plan/version). The root contributing factor is purely
documentation: the example uses a real-looking fictional id with nothing flagging it as a placeholder.

## Decomposition decision (autonomous)

**ONE coherent unit — no split.** The entire fix is confined to a single README section (the config
example block plus one adjacent caveat line). The analysis's "two options" are not two slices: option 2
(user edits their own out-of-repo config) requires no ptp change at all. Placeholder swap + caveat must
land together (either alone is an incomplete fix), so there is exactly one independently-shippable ptp
deliverable. Splitting a sub-paragraph doc fix would add cross-reference overhead for zero benefit.

## Options considered

- **(a) Unmistakable placeholder + caveat (CHOSEN).** Replace `"gpt-5.6"` with
  `"<your-codex-model-id>"` and add a one-line caveat after the block: the value is illustrative and
  must match a model the reader's own Codex CLI/account supports (or omit the key to use the
  `~/.codex/config.toml` default). The angle-bracket convention is universally read as "fill me in,"
  so it directly removes the "looks like a real id" trap that caused the copy-paste. Lowest risk,
  highest value, fully reversible.
- **(b) Substitute a real supported model id.** Rejected: the analysis establishes that valid Codex
  model ids vary by account, plan, and Codex CLI version — ptp cannot know a universally-valid id, so
  hardcoding one risks the same misleading-copy-paste failure for a different account and would go
  stale as OpenAI ships/retires models. Higher maintenance, non-trivial recurrence risk.
- **(c) Drop `model`/`reasoningEffort` from the overview example entirely.** Rejected: both keys are
  legitimately documented and the overview example is more useful showing the full shape; hiding the
  keys pushes discovery entirely onto the dedicated `codex.model` section and loses the at-a-glance
  view. Option (a) keeps the illustration while making it safe.

## Assumptions (documented)

- The two other `gpt-5.6` mentions — `skills/ptp-codex-mode/SKILL.md:113` ("single, space-free tokens
  (e.g. `gpt-5.6`, `high`)") and `skills/ptp-config/SKILL.md:179` ("a Codex model id like `gpt-5.6`")
  — are inline token-shape illustrations in internal skill reference docs, **not** a copy-pasteable
  config template. They are out of scope (documented as a non-goal) to keep the fix focused on the
  copy-paste vector. This is the assumption most likely to be revisited; left deliberately narrow.
- No change to `ptp-codex-mode`'s forgiving no-allow-list reader is warranted (explicit analysis
  conclusion) — this is a docs clarity fix, not a validation change.
- Home capability for the change is `plugin-docs` (the README-documentation spec capability), so the
  fix carries a real spec delta rather than being spec-less.

## Chosen design (summary)

1. In `README.md`, change the example block's `"model": "gpt-5.6",` to
   `"model": "<your-codex-model-id>",`.
2. Add one caveat sentence immediately after the closing ``` fence of that block, stating the model
   value is an illustrative placeholder that must be replaced with a real model id the reader's own
   Codex CLI/account supports (or the key omitted to fall back to `~/.codex/config.toml`), and that an
   unrecognized value is rejected by Codex, which then falls back to its default model.

## Success criteria

- The README config example no longer contains the string `gpt-5.6`.
- The example `codex.model` value is an obvious placeholder (angle-bracket form).
- A caveat line adjacent to the example warns the value must be an account-supported model id.
