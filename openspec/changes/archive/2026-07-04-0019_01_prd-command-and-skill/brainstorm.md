# Brainstorm — `/ptp:prd` command + `ptp-prd` skill (PRD authoring via prd-taskmaster)

**Change id:** `0019_01_prd-command-and-skill`
**Date:** 2026-06-30
**Mode:** Autonomous (no clarifying questions; assumptions documented inline)
**Step:** ptp `/ptp:brainstorm` — produces options + tradeoffs only. No proposal/design/tasks/spec deltas here.

---

## 1. The request (verbatim intent)

> Add a ptp command and skill `"/ptp:prd <changeid> | epic:XXXX | story:XX"` which creates a PRD document, usually for an epic but possibly spanning multiple epics — so it probably belongs in a folder `openspec/prds/`. It is based on **prd-taskmaster**; ptp should *operate* it the same way ptp currently operates OpenSpec and Superpowers. Update the README for this, and for the installation of prd-taskmaster.

So we are adding a **new upstream artifact type** to ptp — a Product Requirements Document — produced by orchestrating an **external tool** (prd-taskmaster), with a thin command + a skill that holds the protocol, and README documentation (both the new command and a new prerequisite).

---

## 2. Context loaded

- **No `prd-taskmaster` / `taskmaster` / `prd` references exist in the repo today** (grep found only the README's "PRD to PR" tagline and plugin metadata). This is a greenfield addition.
- **ptp plugin shape** (`E:\git\AlmogMaayan\ptp`): commands are thin Markdown front-matter files under `commands/`; the real protocol lives in matching skills under `skills/<name>/SKILL.md`. Current version `0.1.28` (`.claude-plugin/plugin.json`).
- **How ptp "operates" its two existing external dependencies** (the pattern the request says to mirror):
  - **OpenSpec** — a **CLI** (`openspec` / `npx -y openspec …`) invoked from Bash, with an `npx` fallback when not globally installed. Used for `list`, `validate`, `archive`.
  - **Superpowers** — a **Claude Code plugin** whose *skills* are invoked via the **Skill tool** (e.g. `superpowers:brainstorming`). ptp **degrades gracefully** when it is absent ("falls back to inline structured work and says so" — README, Prerequisites §2).
  - **Codex** — an optional CLI second reviewer gated by `codex.mode` (`auto` / `required` / `off`) with **non-silent skip**.
- **Lifecycle today** is `brainstorm → plan → apply → review → archive`, with `/ptp:analyze` as an optional read-only Step 0. Change ids are `<epic>_<story>_<kebab-desc>` (epic = 4 digits, story = 2). Selectors are resolved by the shared `ptp-change-selector` skill (`epic:all | epic:0021 | epic:0021 story:01 | story:01 | <bare-id> | omit`).
- **Two precedents for "where does a non-change-folder artifact live?"**: `/ptp:brainstorm-only` writes to a **shared** `openspec/brainstorms/` folder (change-agnostic), whereas `/ptp:brainstorm` writes `brainstorm.md` **inside** the change folder. A PRD is epic-scoped, not change-scoped, so it patterns after the **shared-folder** precedent → `openspec/prds/`.
- **prd-taskmaster** (`anombyte93/prd-taskmaster`, a.k.a. the "Atlas engine"; MIT, **v5.3.0** — stable, not pre-alpha): a Claude Code **plugin/skill** that takes a one-line goal, runs adaptive brainstorming-driven discovery, writes a **graded, placeholder-proof PRD**, then compiles it into a dependency-ordered task graph and (optionally) executes with evidence gates.
  - Install: `/plugin marketplace add anombyte93/prd-taskmaster` → `/plugin install prd`. This installs plugin name **`prd`** (marketplace entry: `atlas-prd-taskmaster`). The `task-master-ai` npm package is **truly optional** — the plugin has its own native mode (writes `.taskmaster/` directly without requiring the CLI); also a `script.py` CLI fallback for zero-dependency installs.
  - **Skills available:** `prd:go` / `prd:atlas` (stateless orchestrator — routes by pipeline phase), `prd:discover` (brainstorming-driven discovery, **interactive** — uses `AskUserQuestion`), `prd:generate` (spec generation + task parsing, **non-interactive**), `prd:handoff`, `prd:execute-task`, `prd:expand-tasks`. The engine has two backends: an **`atlas-engine` MCP server** (preferred when available) and a **`script.py` CLI fallback** (zero-dependency); Phase 0 of every entry point resolves which backend to use.
  - **PRD output location:** `prd:generate` writes the PRD to **`.taskmaster/docs/prd.md`** in the project root. ptp's `ptp-prd` skill must read from this path and copy/relocate to `openspec/prds/<epic>-<slug>.md`.
  - **Non-interactive entry point for ptp:** invoke `prd:generate` directly (not `prd:go` / `prd:atlas` / `prd:discover`, which start with the interactive discovery flow using `AskUserQuestion`). Instead, ptp pre-loads the epic's existing context (brainstorm.md, proposal.md if present, change listing) as the discovery summary, then calls `prd:generate` to produce the validated PRD from that context. This exactly mirrors A7's "non-interactive, assumptions-documenting" contract.
  - Its later phases (task graph + CDD execution loop) **overlap with ptp's own plan/apply/review machinery** — so ptp should consume only its **PRD-authoring** front end (`prd:generate`) and ignore the rest. (Assumption A1, below.)

---

## 3. Assumptions (autonomous — revisit if wrong)

- **A1 — Scope = PRD authoring only.** ptp uses prd-taskmaster's *PRD generation* phase and deliberately **ignores** its task-graph / execution phases; ptp already owns plan/apply/review/archive. The PRD is a *new upstream artifact that feeds `/ptp:plan`*, not a replacement pipeline.
- **A2 — PRD is epic-scoped and lives outside the change folder.** Default output: `openspec/prds/<epic>-<slug>.md` (e.g. `openspec/prds/0019-prd-command-and-skill.md`). A PRD describes the WHAT/WHY of a whole epic *before* it is decomposed into stories, so it does not belong in any single `openspec/changes/<id>/` folder. This mirrors the `openspec/brainstorms/` shared-folder precedent.
- **A3 — Selector maps to a SET OF EPICS.** `ptp-prd` reinterprets the standard selector at **epic granularity**: a bare `<changeid>` or `story:XX` resolves to the change and the PRD is written for *that change's epic*; `epic:XXXX` targets that epic directly; multiple epics (e.g. `epic:0019 epic:0020`, or `epic:all`) are allowed because "can be for multiple epics." Default for a multi-epic target = **one PRD per epic**; a single *combined* PRD across epics is produced only when the user explicitly frames the epics as one initiative (named slug). The core `ptp-change-selector` grammar is **not changed** — `ptp-prd` adds an epic-projection layer on top of it.
- **A4 — prd-taskmaster is operated like Superpowers (Skill-tool invocation), with graceful auto-degrade.** When the prd-taskmaster plugin is available, `ptp-prd` invokes **`prd:generate`** (not `prd:go`/`prd:atlas`/`prd:discover`) to author the PRD non-interactively — ptp pre-loads the epic's existing context as the discovery summary, then `prd:generate` writes `.taskmaster/docs/prd.md`, which `ptp-prd` then **copies/relocates** to `openspec/prds/<epic>-<slug>.md`. `ptp-prd` also handles Phase 0 backend resolution (MCP or `script.py`) as required by the plugin. When the plugin is absent, `ptp-prd` **falls back to writing a structured PRD inline and says so** — exactly the Superpowers fallback contract. (Whether to also support a strict `required` mode is the subject of the options below.)
- **A5 — PRD authoring is high-judgment → run at `opus.high` via `ptp-run-at-model`,** mirroring `/ptp:brainstorm`. The branch guard + selector resolution stay in the outer session; the authoring work runs in one foreground `opus.high` subagent.
- **A6 — Write-capable → `ptp-branch-guard` preamble runs first** (it writes a file, so it is not branch-exempt like `/ptp:status`).
- **A7 — Non-interactive.** prd-taskmaster's `prd:discover` phase uses `AskUserQuestion` and is genuinely interactive. `ptp-prd` bypasses it by invoking `prd:generate` directly with the epic's pre-loaded context as the discovery summary — no `AskUserQuestion`, mirroring `/ptp:plan` and `/ptp:brainstorm` autonomous contracts. The inline-fallback path likewise writes the PRD autonomously with assumptions documented.
- **A8 — No new persisted config key in v1.** Graceful auto-degrade needs no setting (Superpowers has none). A future `prd.mode` (auto/required/off) and `prd.dir` mirroring `codex.mode` is noted as **out of scope** for this change. (Revisit if Option C is chosen.) Note: the v5.3.0 stability removes the "pre-alpha" risk that previously made hard-requiring imprudent; however, ptp's "never fails to start over a missing optional tool" ethos still argues against hard-requiring any external plugin in v1.
- **A9 — README is the only doc surface.** Update the existing `README.md` (prerequisites + workflow + skills table + quick-reference + version history). No new top-level docs file.

---

## 4. Options

### Option A — Thin orchestrator that delegates to prd-taskmaster, auto-degrading (RECOMMENDED)

`/ptp:prd <selector>` is a thin command; `ptp-prd` skill holds the protocol. It resolves the selector to a set of epics (A3), runs the branch guard (A6), then at `opus.high` (A5): **if prd-taskmaster (`prd:generate`) is available, resolve Phase 0 backend, pre-load the epic's existing context, invoke `prd:generate` via the Skill tool**, then copy `.taskmaster/docs/prd.md` to `openspec/prds/<epic>-<slug>.md`; **otherwise author a structured PRD inline and say so** (A4). Output normalized to `openspec/prds/<epic>-<slug>.md` (A2). README gains a prerequisite entry, a Step-0 "PRD" workflow entry, a skills-table row, a quick-ref line, and a version-history bump (A9).

- **What it changes:** +1 command file, +1 skill, +1 output folder convention (`openspec/prds/`), README edits, version bump. No change to existing commands/skills or the selector grammar (only an additive epic-projection layer inside `ptp-prd`).
- **Risk / blast radius:** **Low.** Purely additive; nothing downstream depends on a PRD existing. prd-taskmaster being pre-alpha is de-risked by the auto-degrade fallback — if its interface drifts or it is absent, ptp still produces a PRD inline.
- **Effort:** **Medium.** One command + one skill + README; the fiddly parts are (a) the epic-projection selector layer and (b) the non-interactive invocation + output-relocation contract for prd-taskmaster.
- **Reversibility:** **High.** Delete the command + skill + folder convention + README block. No data migration; PRDs are inert Markdown.
- **Interaction with existing specs:** Introduces a **new capability** ("prd-authoring") to be spec'd in `/ptp:plan`. Consistent with the existing Superpowers degrade contract and the `openspec/brainstorms/` shared-folder precedent. No conflict with `ptp-change-selector` (extends by projection, not modification).

### Option B — Native self-contained PRD skill (borrow the rubric, no external dependency)

`ptp-prd` writes the PRD entirely itself using an internal PRD rubric (sections + a graded-completeness check inspired by prd-taskmaster), with **no** dependency on the prd-taskmaster plugin at all.

- **What it changes:** Same surface as A minus the external-tool integration; the README prerequisite for prd-taskmaster becomes optional/omitted.
- **Risk / blast radius:** **Low-to-medium.** No external coupling (good), but ptp now **owns and must maintain** a PRD-authoring rubric, duplicating a maturing external tool — diverging from the request's explicit "based on prd-taskmaster … operate it the same way as OpenSpec and Superpowers."
- **Effort:** **Medium-high.** Writing a credible PRD rubric + grading heuristic inline is more work than wrapping an existing one.
- **Reversibility:** **High.**
- **Interaction with existing specs:** Same new capability, but **contradicts the stated intent** to orchestrate prd-taskmaster. Loses the "ptp composes best-of-breed external tools" philosophy that defines the project.

### Option C — Hard-required prd-taskmaster (strict, like `codex.mode: required`)

Same as A, but `/ptp:prd` **stops** with a clear install message when prd-taskmaster is not available — no inline fallback. Optionally introduce a `prd.mode` config (`auto`/`required`/`off`) so the strictness is tunable (A8 revisited).

- **What it changes:** Same as A, plus a hard prerequisite and (optionally) a new config key + `ptp-config` registry entry.
- **Risk / blast radius:** **Medium.** Hard-requiring an optional external plugin makes `/ptp:prd` unusable for anyone who hasn't installed it. Cuts against ptp's "never fails to start over a missing optional tool" ethos (Superpowers degrades; Codex `auto` degrades). The stability concern about pre-alpha churn no longer applies (v5.3.0 is stable), but the ethos-consistency concern remains valid regardless of plugin maturity.
- **Effort:** **Medium(-high if config added).**
- **Reversibility:** **High** for the command; **medium** if a config key ships (must stay backward-compatible).
- **Interaction with existing specs:** Would be the **only** ptp dependency with no graceful-degrade path except Codex's opt-in `required` mode — an inconsistency unless gated behind an opt-in `prd.mode`.

---

## 5. Recommendation — **Option A**

Option A is the best fit because it is the **faithful application of ptp's own established pattern**: ptp already treats Superpowers as a Skill-tool dependency that **degrades gracefully and says so**, and treats Codex as an **auto/required/off** optional reviewer with **non-silent skip**. Wrapping prd-taskmaster the same way (invoke-if-present, inline-fallback-if-absent, never hard-fail) is exactly "operate it the same way ptp currently operates OpenSpec and Superpowers" — which is the request's literal instruction.

- It **honors the intent** (based on prd-taskmaster) without betting ptp's usability on a mandatory external plugin — the fallback (A4) absorbs absence or future interface changes.
- It is **purely additive and highly reversible** — lowest blast radius of the three.
- It **keeps the selector grammar untouched** (epic projection is an additive layer), so nothing else in ptp shifts.

**Option C is a reasonable future evolution** — a `prd.mode` config (mirroring `codex.mode`) could let power users hard-require it now that prd-taskmaster is at v5.3.0. That is deliberately **deferred** (A8). **Option B is rejected** because it discards the orchestration philosophy the request explicitly asked for.

### Recommended shape (for `/ptp:plan` to transcribe)

- **Command** `commands/prd.md` — thin front matter (`description`, `argument-hint: "<changeid> | epic:XXXX | story:XX (one or more; omit = all active epics)"`), branch-safety preamble, and "invoke the `ptp-prd` skill, then STOP." Models after `commands/brainstorm.md` + `commands/analyze.md`.
- **Skill** `skills/ptp-prd/SKILL.md` — owns: branch safety; selector→epic projection (A3, referencing `ptp-change-selector`, not restating it); `ptp-run-at-model` at `opus.high` (A5); the prd-taskmaster detect→invoke→relocate flow (A4, A7):
  1. Phase 0: resolve backend (ToolSearch `mcp__atlas-engine__engine_preflight` → MCP-mode or `script.py` CLI fallback)
  2. Pre-load epic context from existing OpenSpec files as the discovery summary
  3. Invoke **`prd:generate`** via Skill tool (not `prd:go`/`prd:atlas`/`prd:discover` — those are interactive)
  4. Copy `.taskmaster/docs/prd.md` → `openspec/prds/<epic>-<slug>.md`
  5. On plugin absence: fall back to inline structured PRD and say so
  — plus: the PRD output schema; the `openspec/prds/<epic>-<slug>.md` naming + collision rule (A2); hard rules (no proposal/design/tasks/spec deltas; no code; recommend `/ptp:plan` as the next step).
- **PRD location:** `openspec/prds/` (new shared folder). One PRD per epic by default; combined doc only for an explicitly unified multi-epic initiative.
- **README edits (A9):**
  1. **Prerequisites** — new subsection "prd-taskmaster *(optional — PRD authoring; degrades gracefully)*" with the `/plugin marketplace add anombyte93/prd-taskmaster` → `/plugin install prd` commands. Note: installs as plugin name `prd` (marketplace entry `atlas-prd-taskmaster`). The `npm install -g task-master-ai` CLI is **truly optional** — the plugin includes a native mode and `script.py` CLI fallback that work without it. Frame like the Superpowers §2 / Codex §3 entries.
  2. **Workflow** — a "Step 0 — PRD (optional, upstream)" entry documenting `/ptp:prd <selector>` and its place *before* brainstorm/plan; note the auto-degrade and the `openspec/prds/` output.
  3. **Skills table** — add a `ptp-prd` row.
  4. **Quick-reference card** — add `/ptp:prd <sel>` near the top of the step-by-step block.
  5. **Version history** — new top row (next patch version) describing the addition.
- **Out of scope (this change):** `prd.mode`/`prd.dir` config keys (A8); consuming prd-taskmaster's task-graph/execution phases (A1); auto-feeding the PRD into `/ptp:plan` (the PRD is read by a human/the planner, not auto-wired).

---

## 6. Handoff

Next step: **`/ptp:plan 0019_01_prd-command-and-skill`** — transcribe this brainstorm (Option A + the recommended shape in §5) into `proposal.md`, `design.md`, `tasks.md`, `effort.md`, and a `specs/prd-authoring/spec.md` delta, then `openspec validate --strict`.
