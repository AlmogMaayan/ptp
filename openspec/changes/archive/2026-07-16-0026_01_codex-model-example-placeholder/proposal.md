# Proposal — 0026_01 codex config example uses an unmistakable placeholder model id

## Why

The README's Configuration example uses a real-looking but fictional `codex.model` id (`"gpt-5.6"`)
with nothing marking it as a placeholder, so a user copy-pasted it verbatim into their real config and
Codex silently rejected the model and fell back to its default. This is a low-risk, high-value
documentation clarity fix that prevents future copy-paste failures.

## What Changes

- Change the `codex.model` value in the README config example block (`README.md:133-141`) from the
  fictional `"gpt-5.6"` to the unmistakable placeholder `"<your-codex-model-id>"`.
- Add a one-line caveat immediately after that example block stating the model value is illustrative
  and must be replaced with a model id the reader's own Codex CLI/account supports (or the key omitted
  to fall back to `~/.codex/config.toml`), and that an unrecognized value is rejected by Codex, which
  then falls back to its default model.

## Context

The README **## Configuration** section (heading at `README.md:120`) shows an illustrative ptp config
JSON block (`README.md:133-141`) whose `codex.model` is `"gpt-5.6"` — a plausible-but-fictional id introduced in commit `406d678`
solely to show JSON shape. The dedicated `### codex.model and codex.reasoningEffort` section
(`README.md:162-179`) already documents the key's semantics (forwarded as `-m <model>`; when unset,
Codex uses the reader's own `~/.codex/config.toml`), but the *example* block gives no signal that
`"gpt-5.6"` is a stand-in. Per `openspec/changes/0026_01_codex-model-example-placeholder/analysis.md`,
a user pasted the example into `~/.claude/ptp/config.json` verbatim; ptp's `codex.model` reader
(`skills/ptp-codex-mode/SKILL.md:57-74`) intentionally forwards any non-empty string without an
allow-list, so `-m gpt-5.6` reached `codex exec`, was rejected under the user's ChatGPT-plan login,
and Codex fell back to its default model. The gap is purely documentation: a real-looking fictional id
in a copy-pasteable example, with no adjacent caveat.

## Goals

- A reader scanning the README config example sees a `codex.model` value that is obviously a
  placeholder to replace, not a ready-to-use real id.
- A reader is explicitly told, adjacent to the example, that the model value must be a model id their
  own Codex CLI/account supports (or the key omitted), and what happens if it is not.
- The string `gpt-5.6` no longer appears in `README.md`.

## Non-goals

- **No change to ptp behavior or the `codex.model` reader.** The forgiving no-allow-list forwarding in
  `ptp-codex-mode` is a deliberate, documented design choice (valid ids vary by account/plan/version)
  and is explicitly left unchanged.
- **No edit to the two internal skill-doc `gpt-5.6` mentions** (`skills/ptp-codex-mode/SKILL.md:113`
  and `skills/ptp-config/SKILL.md:179`). Those are inline token-shape illustrations in reference docs,
  not a copy-pasteable config template, so they are out of scope for this copy-paste-vector fix.
- **No substitution of a specific real model id** into the example — deliberately avoided (see
  Alternatives) because no id is universally valid across accounts/plans/versions.

## Alternatives considered

- **(a) Unmistakable placeholder + caveat — CHOSEN.** Replace with `"<your-codex-model-id>"` and add a
  caveat. Tradeoffs: lowest effort, fully reversible, zero blast radius (docs only); directly removes
  the "looks real" trap via the universally-understood angle-bracket convention. Won because it fixes
  the root contributing factor without any maintenance burden.
- **(b) Substitute a real supported model id.** Tradeoffs: still one-line/reversible, but medium
  recurrence risk — the analysis establishes valid ids vary by account/plan/Codex version, so a
  hardcoded "real" id can be invalid for another account and goes stale as models ship/retire. Rejected
  for the ongoing maintenance and repeat-misleading risk.
- **(c) Remove `model`/`reasoningEffort` from the overview example entirely.** Tradeoffs: eliminates
  the trap but loses the full-shape illustration and pushes all discovery onto the dedicated section.
  Rejected because option (a) keeps the illustration while making it safe.

## Design

Two edits, both within `README.md` (see `design.md` for exact before/after text):

1. In the fenced JSON block at `README.md:133-141`, change the line `    "model": "gpt-5.6",` to
   `    "model": "<your-codex-model-id>",`. The block remains valid, readable JSON and still
   illustrates all three `codex` keys (`mode`, `model`, `reasoningEffort`). `reasoningEffort: "high"`
   is a genuinely valid enum value and is left unchanged.
2. Immediately after the block's closing ``` fence (currently blank line at `README.md:142`), insert a
   single caveat sentence. It must (a) call the model value a placeholder, (b) instruct the reader to
   use a model id their own Codex CLI/account supports or omit the key to fall back to
   `~/.codex/config.toml`, and (c) note that an unrecognized value is rejected by Codex, which then
   falls back to its default model. The caveat is placed before the existing `### codex.mode` heading
   so it reads as a note on the example block, not on any single key section.

No other files change. There is no code path, test, or runtime surface involved.

## Risks & edge cases

- **A reader pastes the literal `<your-codex-model-id>` placeholder.** Then ptp forwards
  `-m <your-codex-model-id>` and Codex rejects it — the same mechanical outcome as today, but the
  angle-bracket string is unmistakably a fill-in, and the new caveat states exactly this, so the reader
  is guided to replace it. Strictly better than the status-quo real-looking id.
- **Markdown/JSON rendering:** the angle brackets `<...>` sit inside a JSON string within a fenced code
  block, so they render literally and do not risk being interpreted as HTML.
- **Duplication drift:** the dedicated `codex.model` section already explains the unset/fallback
  behavior; the new caveat is intentionally a short pointer, not a restatement, to avoid two sources of
  truth diverging.

## Impact

- **Affected spec capability:** `plugin-docs` (`openspec/specs/plugin-docs/spec.md`) — a new ADDED
  requirement governs the README codex config example's placeholder + caveat. Spec delta included at
  `specs/plugin-docs/spec.md`.
- **Backwards-compatibility:** N/A — documentation-only; no runtime, config schema, or CLI behavior
  changes. Existing user configs are unaffected.
- **Telemetry / migration:** none. Docs-only; no migration.

## Success criteria

- `README.md` contains no occurrence of the string `gpt-5.6`.
- The config example block's `codex.model` value is the angle-bracket placeholder
  `"<your-codex-model-id>"`.
- A caveat sentence adjacent to the example warns the value must be a model the reader's own Codex
  CLI/account supports (or the key omitted) and that an unrecognized value is rejected and falls back.
- `npx -y openspec validate 0026_01_codex-model-example-placeholder --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0026_01_codex-model-example-placeholder\brainstorm.md`
- Analysis: `E:\git\AlmogMaayan\ptp\openspec\changes\0026_01_codex-model-example-placeholder\analysis.md`
