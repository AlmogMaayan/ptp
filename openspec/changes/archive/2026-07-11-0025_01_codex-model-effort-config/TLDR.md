# TLDR — 0025_01_codex-model-effort-config

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Let ptp pin the Codex model and reasoning effort via two new layered-config keys
(`codex.model`, `codex.reasoningEffort`) that ptp appends as `-m` / `-c model_reasoning_effort=` flags
to every `codex exec` call — configurable through `/ptp:config`, defaulting to unset (today's exact
behavior).

## What changes

- New config keys `codex.model` (string) and `codex.reasoningEffort` (enum `minimal|low|medium|high`),
  resolved global-then-project (project overrides), forgiving reader, default unset → no flag.
- `ptp-codex-mode` skill becomes the single source of truth for resolving them and for the canonical
  "append `-m`/`-c` before the stdin `-`, keep `-s read-only`" flag rule.
- All 16 `codex exec -s read-only` call sites reference that one rule instead of hardcoding the bare
  invocation.
- `/ptp:config` gains both keys (new `string` value kind for the model); `README` §Configuration
  documents them.
- Both keys unset ⇒ invocation is byte-identical to today: `codex exec -s read-only -`.

## Surface area

- **Files:**
  - `skills/ptp-codex-mode/SKILL.md` — modified — add model/effort resolution + the flag-append rule (SSOT).
  - `skills/ptp-review-loop/SKILL.md`, `commands/codex-review.md`, `commands/codex-review-plan.md` — modified — canonical definers reference the rule.
  - `skills/ptp/SKILL.md`, `skills/ptp-review-brainstorm-full/SKILL.md`, `skills/ptp-review-prd-full/SKILL.md`, `commands/review-full.md`, `commands/review-plan-full.md`, `commands/review-brainstorm-full.md`, `commands/review-prd-full.md`, `commands/codex-review-loop.md`, `commands/codex-review-plan-loop.md`, `commands/codex-review-prd-loop.md`, `commands/codex-review-prd.md`, `commands/codex-review-uncommitted.md`, `agents/ptp-review.md` — modified — one-line reference to the rule.
  - `skills/ptp-config/SKILL.md` — modified — registry + string-kind value branch + table/hard-rules.
  - `README.md` — modified — §Configuration documents both keys; parameter-menu note updated.
  - `openspec/specs/codex-mode/spec.md`, `openspec/specs/config/spec.md` — modified via spec deltas.
  - Possibly `.claude-plugin/plugin.json` / `marketplace.json` / README version table — modified — if repo convention expects a version bump (evaluated during apply).
- **Classes / components:** None.
- **Methods / functions:** None (markdown/JSON-schema contract only).
- **Models / data:** New JSON config keys `codex.model` (string) and `codex.reasoningEffort` (enum) under the existing `codex` block in `~/.claude/ptp/config.json` / `<repo>/.claude/ptp/config.json`.
