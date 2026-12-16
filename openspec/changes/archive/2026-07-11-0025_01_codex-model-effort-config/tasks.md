# Tasks — 0025_01_codex-model-effort-config

Ordered so the SSOT skill defines the rule first, then call sites reference it, then writer + docs,
then verification. This is a markdown/config-contract change to ptp's own source — no application
runtime; "tests" = contract self-consistency + `openspec validate --strict`.

## 1. SSOT: extend `ptp-codex-mode` (resolution + flag-append rule)

- [x] 1.1 In `skills/ptp-codex-mode/SKILL.md`, add a resolution block for `codex.model` (valid iff
  non-empty string) mirroring the existing `codex.mode` §Resolution: global then project, project
  overrides key-by-key, forgiving reader (missing file/key, unparseable JSON, wrong type, empty string
  → unset; never crash/STOP). Default = unset.
- [x] 1.2 In the same file, add a resolution block for `codex.reasoningEffort` (valid iff one of
  `minimal|low|medium|high`), same forgiving posture; an out-of-set value → unset (mirrors `codex.mode`
  out-of-enum handling). Default = unset. State that the two keys resolve independently.
- [x] 1.3 Add a "Canonical Codex invocation flag-append rule" section: assemble
  `codex exec -s read-only [ -m <model> ] [ -c model_reasoning_effort=<effort> ] -` — append `-m <model>`
  iff `codex.model` set, append `-c model_reasoning_effort=<effort>` iff `codex.reasoningEffort` set,
  both BEFORE the trailing stdin `-`; always keep `-s read-only`; never add `--full-auto` /
  `--sandbox workspace-write` / `--dangerously-bypass-approvals-and-sandbox`; both-unset yields exactly
  today's `codex exec -s read-only -`. Note model/effort are single space-free tokens needing no extra
  quoting through `printf '%s' "$PROMPT" | … -`.
- [x] 1.4 Add an orthogonality note: the flag-append rule applies to EVERY `codex exec` — both
  mode-gated dual-reviewer commands AND the always-Codex `/ptp:codex-*` explicit-override commands —
  independent of `codex.mode` (mode gates WHETHER Codex runs; flags configure HOW it runs once invoked).
- [x] 1.5 Update the skill's frontmatter `description` and the "Summary of the contract" section to
  cover model/effort resolution and the flag-append rule (not just `codex.mode`).

## 2. Canonical definers reference the rule

- [x] 2.1 `skills/ptp-review-loop/SKILL.md` — at the codex `reviewer=codex` invocation description and
  the "Codex variants … must run `codex exec -s read-only`" hard rule, reference the `ptp-codex-mode`
  flag-append rule (assemble the invocation per the rule; append resolved `-m`/`-c` flags when set).
  Keep the existing `-s read-only` / stdin / no-sandbox-loosening constraints intact.
- [x] 2.2 `commands/codex-review.md` — at step 5 (the `printf … | codex exec -s read-only -` block) and
  the hard rules, reference the flag-append rule (append resolved flags before the trailing `-` when
  `codex.model`/`codex.reasoningEffort` are set).
- [x] 2.3 `commands/codex-review-plan.md` — same edit at its step 5 invocation block and hard rules.

## 3. Remaining 13 call-site files reference the rule

For each file below, add a one-line reference to the `ptp-codex-mode` flag-append rule WHERE the
`codex exec` invocation is actually described. If a file only mentions Codex narratively without
showing the literal invocation, add the reference only at the invocation description — do NOT fabricate
an invocation line. Verify each file's actual usage before editing.

- [x] 3.1 `skills/ptp/SKILL.md`
- [x] 3.2 `skills/ptp-review-brainstorm-full/SKILL.md`
- [x] 3.3 `skills/ptp-review-prd-full/SKILL.md`
- [x] 3.4 `commands/review-full.md`
- [x] 3.5 `commands/review-plan-full.md`
- [x] 3.6 `commands/review-brainstorm-full.md`
- [x] 3.7 `commands/review-prd-full.md`
- [x] 3.8 `commands/codex-review-loop.md`
- [x] 3.9 `commands/codex-review-plan-loop.md`
- [x] 3.10 `commands/codex-review-prd-loop.md`
- [x] 3.11 `commands/codex-review-prd.md`
- [x] 3.12 `commands/codex-review-uncommitted.md`
- [x] 3.13 `agents/ptp-review.md`

## 4. Writer: extend `ptp-config` registry

- [x] 4.1 In `skills/ptp-config/SKILL.md`, add registry entry `codex.model`
  (`jsonPath: ["codex","model"]`, `kind: "string"`, no fixed values, default unset).
- [x] 4.2 Add registry entry `codex.reasoningEffort` (`jsonPath: ["codex","reasoningEffort"]`,
  `kind: "enum"`, values `minimal|low|medium|high` each with a one-line description, default unset).
- [x] 4.3 Add a step-4 value-selection branch for the new `string` kind: prompt for free text, reject
  empty / whitespace-only input and re-prompt, write the trimmed value verbatim as a JSON string.
- [x] 4.4 Update the step-2 parameter menu prose (now four parameters) and the "Parameter menu" note so
  the menu lists `codex.mode`, `codex.model`, `codex.reasoningEffort`, `review.maxIterations`.
- [x] 4.5 Update the error-handling summary table and hard rules to cover both new keys: enum-constrained
  `codex.reasoningEffort` (never write out-of-set), non-empty-string `codex.model` (reject empty), and
  the shared `codex` non-object parent → STOP guard (already exists for `codex.mode`; confirm it covers
  the new keys). Preserve the safe merge-write (never clobber `deploy`/`codex.mode`/`review`/unknown).

## 5. Docs: README §Configuration

- [x] 5.1 In `README.md` §Configuration (~lines 120-215), add documentation for `codex.model` and
  `codex.reasoningEffort`: meaning, default-unset behavior ("no override — Codex uses your own
  `~/.codex/config.toml`"), the layered global-then-project precedence, and that `/ptp:config` sets
  them.
- [x] 5.2 Update the parameter-menu note (currently ~line 167, "currently only `codex.mode`") to list
  all configurable parameters (`codex.mode`, `codex.model`, `codex.reasoningEffort`,
  `review.maxIterations`).

## 6. Spec deltas

- [x] 6.1 Author `specs/codex-mode/spec.md` delta: ADD "codex.model and codex.reasoningEffort
  resolution from layered config" and "Canonical Codex invocation flag-append rule" requirements with
  scenarios.
- [x] 6.2 Author `specs/config/spec.md` delta: MODIFY "Interactive config editor command" (registry now
  holds four parameters; add the `string` kind) and "Safe merge-write preserves existing configuration"
  (new keys' parents) requirements; ADD "codex.model and codex.reasoningEffort value selection"
  requirement with scenarios.

## 7. Version / changelog convention

- [x] 7.1 Inspect `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, and the README
  version-history table to determine whether repo convention expects a plugin version bump +
  changelog row for this change. If so, apply the bump (patch increment from `0.1.35`) and add the
  changelog row; if the convention is that bumps happen at release/deploy time, leave a note and skip.
  (Convention confirmed: recent feature commits bump both `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json` inline with the change. Bumped `0.1.35` → `0.1.36` in both files
  and added a `0.1.36` row to the README version-history table.)

## 8. Verification (maps to Success criteria)

- [x] 8.1 `grep -rn "flag-append rule" skills commands agents` (or equivalent) confirms all 16
  `codex exec -s read-only` call sites reference the rule; cross-check against the grep list of 16
  files in `proposal.md`.
- [x] 8.2 Confirm `skills/ptp-config/SKILL.md` registry contains `codex.model` + `codex.reasoningEffort`
  with the right kinds, and README documents both.
- [x] 8.3 Read-through confirms the both-unset invocation is byte-identical to today's
  `codex exec -s read-only -` (no flags appended when both keys unset).
- [x] 8.4 Run `npx -y openspec validate 0025_01_codex-model-effort-config --strict` — passes.
