# Design — 0019_01_prd-command-and-skill

This is the architectural drill-down behind `proposal.md > Design`. The change is protocol authoring
(two Markdown files + README + a spec capability), so "design" here means the orchestration contract
the `ptp-prd` skill must encode, the seams it touches, and the precedents it mirrors.

## Component map

```
/ptp:prd <selector>           commands/prd.md          (thin: front matter + branch-guard preamble + invoke skill + STOP)
        │
        ▼
   ptp-prd skill               skills/ptp-prd/SKILL.md  (the protocol; single source of truth)
        │
        ├── ptp-change-selector  (REFERENCED, not modified) — base selector grammar
        │      └── + epic-projection layer (additive, lives inside ptp-prd)
        │
        ├── ptp-branch-guard     (REFERENCED) — outer-session branch safety preamble
        │
        ├── ptp-run-at-model     (REFERENCED) — spawns one foreground opus.high subagent per epic (one per invocation, sequential)
        │
        └── prd-taskmaster `prd:generate`  (EXTERNAL, optional, Skill-tool) — when present
               └── inline structured PRD  (fallback when absent — "say so")

   output → openspec/prds/<epic>-<slug>.md   (new shared folder)
```

## Control flow (outer session vs subagent)

Mirrors the established split used by `/ptp:brainstorm` and documented in `ptp-run-at-model`:

**Outer session (cheap, abort-capable, can launch Workflows):** the thin command runs step 1 then invokes the `ptp-prd` skill, which owns steps 2–3.
1. Run the `ptp-branch-guard` preamble (the command's first action). `/ptp:prd` writes a file, so it is **not** branch-exempt (unlike `/ptp:status`). On `master` → derive a feature-branch name and launch the `ptp-branch-prep` Workflow before any write; on a feature branch → no-op. (A subagent cannot launch a Workflow — this is why the guard stays outer.)
2. `ptp-prd` resolves the selector via `ptp-change-selector` and projects it to a set of epics (the additive projection layer lives in `ptp-prd`). (Read-only; cheap; an empty result reports nothing-to-do and exits without writing.)
3. For each targeted epic, invoke `ptp-run-at-model` at `opus.high` (one foreground subagent per epic, in sequence — no fan-out, per the `ptp-run-at-model` one-subagent-per-invocation rule).

**Subagent (`opus.high`, non-interactive, does the authoring):**
4. Its own `ptp-branch-guard` check is a **no-op** (HEAD already on the feature branch) — it MUST NOT launch `ptp-branch-prep`.
5. Phase 0 backend resolution → context pre-load → `prd:generate` (or inline fallback) → relocate output.
6. Return a terminal state (completed / refused / needs-human-action) relayed per `ptp-run-at-model`.

## prd-taskmaster integration contract (the load-bearing detail)

The brainstorm pins these facts about prd-taskmaster v5.3.0; the skill encodes them precisely:

| Concern | Decision |
|---|---|
| Which skill to invoke | **`prd:generate` only** — it is the non-interactive spec-generation entry point. `prd:go` / `prd:atlas` / `prd:discover` start the interactive `AskUserQuestion` discovery flow and MUST NOT be invoked from the non-interactive subagent. |
| Backend (Phase 0) | Probe for the atlas-engine MCP backend (e.g. ToolSearch `mcp__atlas-engine__engine_preflight`); present → MCP mode; absent → `script.py` CLI fallback. If neither resolves, treat the plugin as effectively absent and degrade inline. |
| Replacing `prd:discover` | Pre-load the epic's existing OpenSpec context — aggregated across **every change in the epic** (ascending story order): each change's `brainstorm.md` and `proposal.md` (when present) plus the epic's change listing; missing files are skipped — as the discovery summary fed to `prd:generate`. This is how ptp gets a validated PRD without the interactive discovery phase. |
| Output path | `prd:generate` writes `.taskmaster/docs/prd.md` in the project root. To avoid mistaking a stale prior-run file for fresh output, the skill **renames any pre-existing `.taskmaster/docs/prd.md` aside before invoking `prd:generate`** (preservation-safe — never deleted) and accepts only a newly created, **non-empty** file afterward; it then **moves** (relocates, not copies) that file to `openspec/prds/<epic>-<slug>.md`. If no fresh non-empty file is produced, it reports and falls back inline (the renamed prior file is left on disk). |
| Absent / failed / interface drift | When the plugin or backend is absent, the `prd:generate` entry point is unresolvable (interface drift), or generation produces no fresh output: author a structured PRD inline (autonomous, assumptions documented) and **say so** in the report — the Superpowers degrade contract. The inline PRD carries the minimum PRD schema (Problem/Why, Goals, Non-goals, Scope, Users/Stakeholders, Requirements, Acceptance criteria, Dependencies, Risks, Open questions). |

## Selector → epic projection (additive layer)

The base grammar is owned by `ptp-change-selector` and is **not** changed. `ptp-prd` adds a projection
on top:

- `<bare-id>` or `story:NN` → the change's **epic** (PRDs are epic-scoped, not story-scoped).
- `epic:XXXX` → that epic directly.
- multiple targets (`epic:0019 epic:0020`) or `epic:all` → multiple epics.
- omit → all active epics.

**Multi-target disambiguation.** The base grammar's compound form `epic:XXXX story:NN` binds as a
**single** selector and is never split into `epic:XXXX` + `story:NN`; any remaining
whitespace-separated tokens are then independent selectors. Each selector is resolved via
`ptp-change-selector` and projected to its epic, and the resulting epics are **unioned** — so the
projection is order- and grouping-independent. For example `/ptp:prd epic:0019 story:02` parses as the
single compound selector `epic:0019 story:02` (projecting to epic `0019` only); a three-token input
like `/ptp:prd epic:0019 story:02 epic:0020` parses as the compound `epic:0019 story:02` plus the
independent `epic:0020`, projecting to epics `0019` and `0020`. This binding rule lives in the additive
`ptp-prd` layer; the base grammar is unchanged.

**v1 behavior:** always one PRD per epic (loop one `prd:generate` per epic) — never a silent merge of
unrelated epics. A single **combined** multi-epic PRD is **deferred**: the command is non-interactive
and the selector grammar (unchanged by this change) exposes no form to name a unified initiative.

## Output naming and collision

- Path: `openspec/prds/<epic>-<slug>.md` (e.g. `openspec/prds/0019-prd-command-and-skill.md`).
- `<slug>` derives, selector-independently, from the `<desc>` of the epic's **lowest-numbered story** (e.g. `0019_01_prd-command-and-skill` → `prd-command-and-skill`), so every selector that targets the same epic yields the same filename. This is the single naming rule — there is no alternative source.
- Re-running for the same epic overwrites that epic's PRD deterministically (idempotent). The skill states this rule so behavior is predictable.

## Precedents mirrored (so the author copies, not invents)

- **Thin command + rich skill:** `commands/brainstorm.md` → its skill; `commands/analyze.md` → `ptp-analyze`.
- **Shared non-change-folder artifact:** `/ptp:brainstorm-only` → `openspec/brainstorms/`. `/ptp:prd` → `openspec/prds/`.
- **Graceful degrade + "say so":** Superpowers (README Prerequisites §2); Codex `auto` non-silent skip.
- **Run at a deterministic model:** `/ptp:brainstorm` runs its work at `opus.high` via `ptp-run-at-model`.
- **Branch-guard ordering:** every write-capable ptp command runs the `ptp-branch-guard` preamble first; the wrapped subagent's guard is a no-op.

## Tradeoffs folded in

- **Why `opus.high`, not the session model:** PRD authoring is high-judgment (synthesizing an epic's WHAT/WHY); determinism matters, so it runs in a fixed-model subagent like `/ptp:brainstorm`.
- **Why no `prd.mode` config (v1):** auto-degrade needs no setting (Superpowers has none). A future `prd.mode` (auto/required/off) mirroring `codex.mode` is a clean evolution but adds a config key + `ptp-config` registry entry for no v1 benefit — deferred.
- **Why ignore prd-taskmaster's task-graph/execution phases:** they overlap ptp's own plan/apply/review/archive; consuming them would create two competing pipelines. ptp uses only the PRD-authoring front end.
- **Why one subagent per epic (not a fan-out):** consistency with the `ptp-run-at-model` one-foreground-subagent-per-invocation rule; PRDs are independent and sequential authoring keeps the contract simple.
