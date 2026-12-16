# Proposal — 0019_01_prd-command-and-skill

## Why

ptp's lifecycle starts at brainstorm/plan, but an epic that spans multiple stories often needs a
single upstream **Product Requirements Document** describing the WHAT/WHY before decomposition.
Adding a `/ptp:prd` command that orchestrates the external `prd-taskmaster` plugin (the same way ptp
already orchestrates OpenSpec and Superpowers) fills that gap without ptp owning a PRD rubric itself.

## What Changes

- **ADDED** `commands/prd.md` — thin entry point for `/ptp:prd <selector>` (branch-safety preamble, invokes the `ptp-prd` skill, then STOPs)
- **ADDED** `skills/ptp-prd/SKILL.md` — the PRD-authoring protocol: selector→epic projection, `ptp-run-at-model` at `opus.high`, prd-taskmaster `prd:generate` detect→invoke→relocate, inline auto-degrade fallback, output to `openspec/prds/`
- **ADDED** `openspec/prds/` — new shared output folder *convention* for epic-scoped PRDs (`<epic>-<slug>.md`), created on first use (a runtime-created path, like the `openspec/brainstorms/` precedent — not a tracked empty directory)
- **ADDED** spec capability `prd-authoring` — new capability; this change authors the delta at `openspec/changes/0019_01_prd-command-and-skill/specs/prd-authoring/spec.md`, and the base `openspec/specs/prd-authoring/spec.md` is created on archive
- **MODIFIED** `README.md` — new prerequisite entry (prd-taskmaster, optional), a Step-0 PRD workflow entry, a skills-table row, a quick-reference line, and a version-history bump
- **MODIFIED** `.claude-plugin/plugin.json` — version bump kept in sync with the new README version-history row

## Context

ptp commands are thin Markdown front-matter files under `commands/`; the real protocol lives in
matching skills under `skills/<name>/SKILL.md` (see `commands/brainstorm.md` →
`skills/ptp-brainstorm-full/SKILL.md` for the pattern). ptp already operates two external
dependencies in two distinct ways: **OpenSpec** as a CLI invoked from Bash, and **Superpowers** as a
Claude Code plugin whose skills are invoked via the Skill tool and which **degrades gracefully** when
absent (`README.md` Prerequisites §2). **Codex** is an optional CLI reviewer gated by `codex.mode`
with non-silent skip.

There is no PRD artifact today. There are two precedents for "where does a non-change-folder artifact
live?": `/ptp:brainstorm-only` writes to the shared `openspec/brainstorms/` folder (change-agnostic),
whereas `/ptp:brainstorm` writes `brainstorm.md` inside the change folder. A PRD is epic-scoped, not
change-scoped, so it patterns after the shared-folder precedent → a new `openspec/prds/` folder.

`prd-taskmaster` (`anombyte93/prd-taskmaster`, the "Atlas engine"; MIT, v5.3.0; installs as plugin
name `prd`) takes a one-line goal and authors a graded, placeholder-proof PRD. Its
**non-interactive** entry point is the `prd:generate` skill, which writes the PRD to
`.taskmaster/docs/prd.md`. Its later task-graph/execution phases overlap with ptp's own
plan/apply/review machinery and are deliberately ignored here.

## Goals

- User can run `/ptp:prd <changeid | epic:XXXX | story:XX>` (one or more targets; omit = all active epics) and get an epic-scoped PRD at `openspec/prds/<epic>-<slug>.md`.
- When the `prd-taskmaster` plugin is present, `ptp-prd` resolves the backend (Phase 0), pre-loads the epic's existing OpenSpec context as the discovery summary, invokes `prd:generate` non-interactively, then relocates `.taskmaster/docs/prd.md` to `openspec/prds/<epic>-<slug>.md`.
- When the plugin is absent, `ptp-prd` authors a structured PRD inline and says so (graceful auto-degrade, mirroring the Superpowers contract).
- The command runs at `opus.high` via `ptp-run-at-model`, runs the `ptp-branch-guard` preamble first (it writes a file), and is fully non-interactive (no `AskUserQuestion`).
- The selector is projected to a SET OF EPICS via an additive layer inside `ptp-prd`; the shared `ptp-change-selector` grammar is unchanged. Always one PRD per epic in v1 (a combined multi-epic PRD is deferred — the non-interactive command exposes no selector form to request one; see Non-goals).
- After writing the PRD, the command recommends `/ptp:plan` as the next step.

## Non-goals

- **Does not modify `ptp-change-selector`** — the epic projection is an additive layer on top of the existing grammar, not a grammar change.
- **Does not consume prd-taskmaster's task-graph / execution phases** — ptp owns plan/apply/review/archive; only the PRD-authoring front end (`prd:generate`) is used.
- **Does not auto-feed the PRD into `/ptp:plan`** — the PRD is read by a human/the planner, not auto-wired downstream.
- **Does not add `prd.mode` / `prd.dir` config keys** — graceful auto-degrade needs no setting (Superpowers has none); a future tunable strictness mode is explicitly deferred.
- **Does not emit a single combined multi-epic PRD (v1)** — `/ptp:prd` always writes one PRD per epic. A combined PRD for a unified multi-epic initiative is deferred: the command is non-interactive and the selector grammar (which this change does not modify) exposes no form to name such an initiative.
- **Does not emit `proposal.md` / `design.md` / `tasks.md` / spec deltas / code** from `/ptp:prd` — it produces only a PRD.
- **Does not hard-require prd-taskmaster** — `/ptp:prd` never fails to start over the missing optional plugin.

## Alternatives considered

### Option A — Thin orchestrator that delegates to prd-taskmaster, auto-degrading (CHOSEN)

`/ptp:prd` is a thin command; `ptp-prd` holds the protocol. If `prd:generate` is available it is
invoked non-interactively and its output relocated; otherwise a structured PRD is authored inline and
said so.

- **Risk / blast radius:** Low — purely additive; nothing downstream depends on a PRD existing; the auto-degrade fallback absorbs plugin absence or interface drift.
- **Effort:** Medium — one command + one skill + README; the fiddly parts are the epic-projection selector layer and the non-interactive invocation + output-relocation contract.
- **Reversibility:** High — delete the command, skill, folder convention, README block; PRDs are inert Markdown.
- **Why chosen:** It is the faithful application of ptp's own established pattern — Superpowers degrades gracefully and says so; Codex is auto/required/off with non-silent skip. Wrapping prd-taskmaster the same way is exactly "operate it the same way ptp currently operates OpenSpec and Superpowers," which is the request's literal instruction. It honors the intent without betting ptp's usability on a mandatory external plugin, and keeps the selector grammar untouched.

### Option B — Native self-contained PRD skill (no external dependency)

`ptp-prd` writes the PRD entirely itself using an internal PRD rubric, with no dependency on
prd-taskmaster at all.

- **Risk / blast radius:** Low-to-medium — no external coupling, but ptp now owns and must maintain a PRD rubric, duplicating a maturing external tool.
- **Effort:** Medium-high — writing a credible PRD rubric + grading heuristic inline is more work than wrapping an existing one.
- **Reversibility:** High.
- **Why rejected:** Contradicts the stated intent to orchestrate prd-taskmaster, and loses the "ptp composes best-of-breed external tools" philosophy that defines the project.

### Option C — Hard-required prd-taskmaster (strict, like `codex.mode: required`)

Same as A, but `/ptp:prd` STOPs with an install message when prd-taskmaster is absent — no inline
fallback; optionally introduces a `prd.mode` config.

- **Risk / blast radius:** Medium — hard-requiring an optional external plugin makes `/ptp:prd` unusable for anyone who hasn't installed it, cutting against ptp's "never fails to start over a missing optional tool" ethos.
- **Effort:** Medium (higher if config added).
- **Reversibility:** High for the command; medium if a config key ships.
- **Why rejected (deferred):** It would be the only ptp dependency with no graceful-degrade path except Codex's opt-in `required` mode. A `prd.mode` config mirroring `codex.mode` is a reasonable future evolution but is deliberately out of scope here.

## Design

### Command (`commands/prd.md`)

A thin entry point modeled on `commands/brainstorm.md` + `commands/analyze.md`:

- Front matter: `description`, `argument-hint: "<changeid> | epic:XXXX | story:XX (one or more; omit = all active epics)"`.
- A `ptp-branch-guard` branch-safety preamble (references the skill, does not restate it): on `master` derive `ptp/<...>` and launch `ptp-branch-prep` before any write; on a feature branch, no-op.
- "Invoke the `ptp-prd` skill, then STOP."
- Hard rules: no proposal/design/tasks/spec deltas/code; recommend `/ptp:plan` next.

### Skill (`skills/ptp-prd/SKILL.md`)

Owns the protocol. After the outer branch guard, the skill:

1. **Selector → epic projection (A3).** References `ptp-change-selector` for the base grammar (`epic:all | epic:XXXX | epic:XXXX story:NN | story:NN | <bare-id> | omit`), then projects the resolved target(s) to a SET OF EPICS: a bare `<changeid>` or `story:NN` resolves to its change's epic; `epic:XXXX` targets that epic; multiple epics / `epic:all` are allowed; omit → all active epics (if none are active, report nothing-to-do and exit without writing). The compound `epic:XXXX story:NN` form binds as one selector; multiple whitespace-separated selectors are each projected to their epic and **unioned** (order- and grouping-independent). Always **one PRD per epic** (a combined multi-epic PRD is out of scope for v1 — see Non-goals). The grammar itself is not modified — this is an additive projection layer owned by `ptp-prd`.
2. **`ptp-run-at-model` at `opus.high` (A5).** PRD authoring is high-judgment; the authoring work runs in one foreground `opus.high` subagent **per targeted epic** (`ptp-run-at-model` spawns one subagent per invocation, called once per epic in sequence). The branch guard + selector resolution stay in the outer session. The subagent's own branch guard is a no-op (HEAD already on the feature branch) — it must NOT launch `ptp-branch-prep`.
3. **Detect prd-taskmaster `prd:generate` (A4, A7).** Per epic:
   - **Phase 0 — backend resolution:** probe for the atlas-engine MCP backend (e.g. ToolSearch for `mcp__atlas-engine__engine_preflight`); if present use MCP mode, else fall back to the `script.py` CLI. This mirrors prd-taskmaster's own Phase-0 requirement.
   - **Pre-load epic context** by aggregating, across **every change in the epic** (ascending story order), each change's `brainstorm.md` and `proposal.md` (when present) plus the epic's change listing, to use as the discovery summary — this replaces the interactive `prd:discover` flow. Missing files are skipped.
   - **Invoke `prd:generate`** via the Skill tool (NOT `prd:go` / `prd:atlas` / `prd:discover`, which start the interactive `AskUserQuestion` discovery flow).
   - **Relocate output:** rename any pre-existing `.taskmaster/docs/prd.md` aside before invoking `prd:generate` (preservation-safe — never deleted — so a stale prior-run file is never mistaken for fresh output), then **move** (not copy) the freshly created, **non-empty** `.taskmaster/docs/prd.md` → `openspec/prds/<epic>-<slug>.md`; if no fresh non-empty file is produced, report and fall back inline (the renamed prior file is left on disk).
4. **Inline fallback (A4).** If the plugin/skill/backend is absent, its `prd:generate` entry point is unresolvable (interface drift), or generation produces no fresh output, author a structured PRD inline (autonomous, assumptions documented) and **say so explicitly** in the report. The inline PRD carries the minimum PRD schema: Problem/Why, Goals, Non-goals, Scope, Users/Stakeholders, Requirements, Acceptance criteria, Dependencies, Risks, Open questions.
5. **Output normalization (A2).** All paths normalize to `openspec/prds/<epic>-<slug>.md`. The `<slug>` derives selector-independently from the `<desc>` of the epic's lowest-numbered story, so every selector targeting the same epic yields the same filename; re-running overwrites that epic's PRD.
6. **Hard rules:** non-interactive (no `AskUserQuestion`); no proposal/design/tasks/spec deltas; no code; recommend `/ptp:plan` next.

### Output location

`openspec/prds/` — a new shared folder (the `openspec/brainstorms/` shared-folder precedent). One PRD
per epic, always in v1 (a combined multi-epic doc is deferred — see Non-goals).

### README edits (A9)

1. **Prerequisites** — new subsection "prd-taskmaster *(optional — PRD authoring; degrades gracefully)*" with `/plugin marketplace add anombyte93/prd-taskmaster` → `/plugin install prd`; note it installs as plugin name `prd` (marketplace entry `atlas-prd-taskmaster`) and that the `npm install -g task-master-ai` CLI is truly optional (the plugin has a native mode + `script.py` fallback). Framed like the Superpowers §2 / Codex §3 entries.
2. **Workflow** — a "Step 0 — PRD (optional, upstream)" entry documenting `/ptp:prd <selector>`, its place before brainstorm/plan, the auto-degrade, and the `openspec/prds/` output.
3. **Skills table** — a `ptp-prd` row.
4. **Quick-reference card** — a `/ptp:prd <sel>` line near the top of the step-by-step block.
5. **Version history** — a new top row (next patch version) describing the addition.

## Risks & edge cases

- **prd-taskmaster absent:** auto-degrade authors a structured PRD inline and says so — `/ptp:prd` never fails to start.
- **prd-taskmaster present but its interface drifts** (e.g. `prd:generate` renamed, output path changes): the skill's detect step does not find the expected skill/output → falls back to inline authoring. The brainstorm notes v5.3.0 is stable, lowering this risk.
- **Backend resolution (Phase 0):** neither MCP nor `script.py` available even though the plugin is "installed" → treat as absent and fall back inline, reporting the degrade.
- **`.taskmaster/docs/prd.md` missing after `prd:generate`** (generation failed): report the failure and fall back inline rather than copying a nonexistent file.
- **Stale `.taskmaster/docs/prd.md` from a prior run:** before invoking `prd:generate`, rename any pre-existing `.taskmaster/docs/prd.md` aside (preservation-safe — never deleted) so a stale file cannot be mistaken for fresh output; relocate only a file freshly created by the current invocation, and only if it is non-empty; otherwise report and fall back inline (the renamed prior file is left on disk).
- **Filename collision** in `openspec/prds/` (re-running for the same epic, or two epics with the same slug): define an overwrite/disambiguation rule in the skill (default: deterministic `<epic>-<slug>.md`, re-run overwrites the same epic's PRD).
- **Multi-epic / `epic:all` targets:** one PRD per epic (loop, one `prd:generate` per epic) — unrelated epics are never silently merged; a combined PRD is deferred (no non-interactive selector form names a unified initiative).
- **Empty selector (omit):** resolves to all active epics; with no active changes, report nothing-to-do rather than erroring.
- **Interactive-skill trap:** invoking `prd:go`/`prd:atlas`/`prd:discover` would trigger `AskUserQuestion` and hang the non-interactive subagent — the skill MUST invoke `prd:generate` only.

## Impact

- **Affected spec capabilities:** new capability `prd-authoring` (`openspec/specs/prd-authoring/spec.md`, created on archive). No existing capability is modified. `ptp-change-selector` is referenced but not changed.
- **Backwards-compatibility:** N/A — purely additive; no existing command, skill, selector grammar, or config key changes. PRDs are inert Markdown.
- **Telemetry / docs / migration:** README is updated by this change (prerequisite + workflow Step 0 + skills table + quick-ref + version history), and `.claude-plugin/plugin.json` is bumped to match the new version-history row. No migration. New `openspec/prds/` folder is created on first use.

## Success criteria

- `commands/prd.md` and `skills/ptp-prd/SKILL.md` exist and follow the thin-command / rich-skill pattern.
- Running `/ptp:prd <selector>` produces `openspec/prds/<epic>-<slug>.md` for each targeted epic.
- With prd-taskmaster present, `prd:generate` is invoked (not `prd:go`/`prd:atlas`/`prd:discover`) and its `.taskmaster/docs/prd.md` output is relocated into `openspec/prds/`.
- With prd-taskmaster absent, a structured PRD is authored inline and the report says so.
- `/ptp:prd` runs the branch guard first, runs at `opus.high`, is non-interactive, emits no proposal/design/tasks/spec deltas/code, and recommends `/ptp:plan` next.
- The `ptp-change-selector` skill file is unchanged.
- README gains the five documented edits.
- `openspec validate 0019_01_prd-command-and-skill --strict` passes.

## Source

`E:\git\AlmogMaayan\ptp\openspec\changes\0019_01_prd-command-and-skill\brainstorm.md`
