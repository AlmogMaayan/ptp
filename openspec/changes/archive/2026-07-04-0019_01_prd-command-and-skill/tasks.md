# Tasks — 0019_01_prd-command-and-skill

## Implementation tasks

- [x] Create `commands/prd.md` — thin entry point for `/ptp:prd` that:
  - has front matter with `description` and `argument-hint: "<changeid> | epic:XXXX | story:XX (one or more; omit = all active epics)"`
  - documents the inputs (`$ARGUMENTS` = one or more selectors)
  - runs the `ptp-branch-guard` branch-safety preamble first (references the skill, does not restate it; on `master` derive `ptp/<...>` + launch `ptp-branch-prep` before any write; on a feature branch, no-op)
  - states that the command delegates selector resolution, epic projection, and PRD authoring to the `ptp-prd` skill — which resolves + projects in the outer session, then runs the per-epic authoring in `opus.high` subagents
  - "invoke the `ptp-prd` skill, then STOP"
  - lists hard rules: no proposal/design/tasks/spec deltas/code; non-interactive; recommend `/ptp:plan` next
  - models after `commands/brainstorm.md` + `commands/analyze.md`

- [x] Create `skills/ptp-prd/SKILL.md` — owns the PRD-authoring protocol:
  - **Purpose** — one-paragraph description: thin orchestrator wrapping prd-taskmaster's `prd:generate` with graceful auto-degrade, producing epic-scoped PRDs in `openspec/prds/`
  - **Inputs** — the resolved selector / set of epics
  - **Selector → epic projection (A3)** — reference `ptp-change-selector` for the base grammar (do NOT restate it); add the additive epic-projection layer: `<bare-id>`/`story:NN` → its epic; `epic:XXXX` → that epic; multiple / `epic:all` → multiple epics; omit → all active epics (if none are active, report nothing-to-do and exit without writing); the compound `epic:XXXX story:NN` form binds as one selector while remaining whitespace-separated tokens are independent selectors, each projected to its epic and unioned (order/grouping-independent); always one PRD per epic (a combined multi-epic PRD is out of scope for v1 — the non-interactive command exposes no input to request one)
  - **Run at model (A5)** — `ptp-run-at-model` at `opus.high`; one foreground subagent per epic, in sequence; the subagent's own branch guard is a no-op (it must NOT launch `ptp-branch-prep`)
  - **Phase 0 backend resolution (A4)** — probe the atlas-engine MCP backend (e.g. ToolSearch `mcp__atlas-engine__engine_preflight`) → MCP mode, else `script.py` CLI fallback; neither → treat as absent and degrade inline
  - **Context pre-load (A7)** — aggregate, across every change in the epic (ascending story order), each change's `brainstorm.md` and `proposal.md` (when present) plus the epic's change listing, as the discovery summary that replaces the interactive `prd:discover`; skip missing files
  - **Invoke `prd:generate`** via the Skill tool — explicitly NOT `prd:go` / `prd:atlas` / `prd:discover` (interactive `AskUserQuestion`)
  - **Relocate output** — rename any pre-existing `.taskmaster/docs/prd.md` aside before invoking `prd:generate` (preservation-safe — never deleted), accept only a freshly created **non-empty** file, then **move** (not copy) it → `openspec/prds/<epic>-<slug>.md`; if no fresh non-empty file is produced, fall back inline; derive `<slug>` selector-independently from the epic's lowest-numbered story `<desc>` (the single naming rule); re-run overwrites the same epic's PRD deterministically
  - **Inline fallback (A4)** — on plugin/skill/backend absence, an unresolvable `prd:generate` entry point (interface drift), or generation failure / no fresh output, author a structured PRD inline (minimum schema: Problem/Why, Goals, Non-goals, Scope, Users/Stakeholders, Requirements, Acceptance criteria, Dependencies, Risks, Open questions) and **say so**
  - **Hard rules** — non-interactive (no `AskUserQuestion`); no proposal/design/tasks/spec deltas; no code; recommend `/ptp:plan` next; never hard-fail over the missing optional plugin

- [x] Create the `openspec/prds/` folder convention (documented in the skill + README; the directory is created at runtime on first use — a runtime-created, untracked path like `openspec/brainstorms/`, NOT a tracked empty directory and NO `.gitkeep`)

- [x] Update `README.md` — five edits (A9):
  - **Prerequisites** — new subsection "prd-taskmaster *(optional — PRD authoring; degrades gracefully)*": `/plugin marketplace add anombyte93/prd-taskmaster` → `/plugin install prd`; note plugin name `prd` (marketplace entry `atlas-prd-taskmaster`) and that `npm install -g task-master-ai` is truly optional (native mode + `script.py` fallback). Frame like the Superpowers §2 / Codex §3 entries
  - **Workflow** — a "Step 0 — PRD (optional, upstream)" entry: `/ptp:prd <selector>`, placed before brainstorm/plan; note the auto-degrade and the `openspec/prds/` output
  - **Skills table** — a `ptp-prd` row
  - **Quick-reference card** — a `/ptp:prd <sel>` line near the top of the step-by-step block
  - **Version history** — a new top row (next patch version) describing the addition

- [x] Bump the plugin version in `.claude-plugin/plugin.json` to match the new version-history row (keep the two in sync)

- [x] Create `openspec/changes/0019_01_prd-command-and-skill/specs/prd-authoring/spec.md` — spec deltas for the new `prd-authoring` capability (command requirement + skill requirement, each with scenarios)

## Verification task

- [x] Verify: `openspec validate 0019_01_prd-command-and-skill --strict` passes with no errors
- [x] Verify: `commands/prd.md` front matter has both `description` and `argument-hint`
- [x] Verify: `skills/ptp-prd/SKILL.md` has all required sections (Purpose, Inputs, selector→epic projection, run-at-model, Phase 0, context pre-load, invoke `prd:generate`, relocate, inline fallback, hard rules)
- [x] Verify: the skill invokes `prd:generate` and explicitly forbids `prd:go`/`prd:atlas`/`prd:discover`
- [x] Verify: `skills/ptp-change-selector/SKILL.md` is unchanged (epic projection is additive, inside `ptp-prd`)
- [x] Verify: README has all five edits and `.claude-plugin/plugin.json` version matches the new version-history row
- [x] Verify: spec delta adds both requirements (command + skill) with ≥2 scenarios each, including the auto-degrade and non-interactive scenarios, the empty-selection nothing-to-do behavior, and the inline-fallback minimum PRD schema
- [x] Verify (Success criteria mapping): the artifacts satisfy every bullet in `proposal.md > Success criteria`
