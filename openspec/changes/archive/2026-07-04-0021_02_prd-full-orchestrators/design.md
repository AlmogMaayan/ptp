# Design — 0021_02_prd-full-orchestrators

Docs/protocol change (Markdown command + skill files), no executable code. The "design" is the precise
contract for each new file, grounded in the brainstorm and plan `-full` orchestrators, and depending on
slice `0021_01`'s `kind = prd` loop + `ptp-review-prd` skill.

## 1. `commands/review-prd-full.md` (new) + `skills/ptp-review-prd-full/SKILL.md` (new)

Mirror `commands/review-plan-full.md` (and `commands/review-brainstorm-full.md`), retargeted to
`kind = prd`, epic-scoped, no `openspec validate`.

**Command (`commands/review-prd-full.md`)** — thin:
- Front matter: dual-reviewer inline-fix PRD-review loop; Superpowers then Codex per `codex.mode`;
  Phase 2 only if Phase 1 converges; epic-scoped; no `openspec validate`.
- Inputs: epic selector (reuse the `ptp-prd` projection); iterate per epic.
- **Branch safety (outer):** run the `ptp-branch-guard` preamble (it edits the PRD inline).
- **Preconditions (outer, abort-guaranteeing):** resolve `codex.mode` per `ptp-codex-mode` (only
  `required` + `codex` missing STOPs); selector disambiguation that STOPs. PRD-file existence is NOT an
  outer abort (a missing PRD becomes Phase 1's unfixable Critical via the slice-1 loop).
- Invokes `ptp-run-at-model` at `opus.high`, passing the resolved `codex.mode` decision; the **whole**
  two-phase orchestration runs in one subagent (no phase-splitting, no nesting guard — every inner step
  is inline skill work or an external `codex exec` Bash subprocess).
- Keep thin: the two phases, the gate, the combined terminal state, the report shape, the
  single-combined-marker-write protocol, and the no-`openspec validate` divergence live in the skill.
- Hard rules (retargeted from `review-plan-full`): don't start Phase 2 unless Phase 1 `DONE`; no
  `/ptp:apply`; no archive; no auto-commit; never fix an unconfirmed finding; don't count
  manual-check/test-only findings; never regenerate the PRD via `/ptp:prd`; **no `openspec validate`**;
  Codex read-only over stdin only; cap per phase from `review.maxIterations` (default 5).

**Skill (`skills/ptp-review-prd-full/SKILL.md`)** — substance, mirroring `ptp-review-brainstorm-full`:
- **Inputs:** resolved epic + PRD path, pre-resolved `codex.mode` decision.
- **Phase 1 — Superpowers `kind = prd` loop:** invoke `ptp-review-loop` with `kind = prd`,
  `reviewer = superpowers`, the resolved epic/PRD path, and `deferMarker = true`.
- **Phase-1-gates-Phase-2 gate:** Phase 2 starts only if Phase 1 terminates `DONE` AND the
  `ptp-codex-mode` decision permits Codex. If the decision is to skip (`off`, or `auto` + `codex`
  absent) → terminate in the green state `PHASE 1 DONE — CODEX SKIPPED (mode=…)`. If Phase 1
  `ITERATION CAP REACHED` → STOP (Phase 2 never starts).
- **Phase 2 — Codex `kind = prd` loop:** invoke `ptp-review-loop` with `kind = prd`, `reviewer = codex`,
  `deferMarker = true`. Phase 2 starts with fresh loop state (Phase 1's rejected set does not carry).
- **Combined marker (single write):** after the run resolves, perform exactly ONE write to
  `openspec/prds/reviews/<epic>-<slug>.json` per the slice-1 marker protocol: `kind: "prd"`,
  `reviewers` = union of phases that ran (`["superpowers"]` if Phase 1 capped or Codex skipped;
  `["superpowers","codex"]` if both ran), `terminalState`/`iterations` = the last phase that ran, atomic
  write-temp-then-rename. No phase writes its own marker (both `deferMarker = true`).
- **Combined summary + terminal states:** identical shape to `review-plan-full` — `BOTH PHASES DONE`,
  `PHASE 1 DONE — CODEX SKIPPED (mode=…)`, `ITERATION CAP REACHED`, `PHASE 2 ITERATION CAP REACHED`;
  next-step on green → `/ptp:plan <change-id>`.
- **No `openspec validate`** — stated explicitly (the one divergence from `review-plan-full`).
- Iterate per epic for a multi-epic selector; one combined marker per epic.

## 2. `commands/prd-full.md` (new) + `skills/ptp-prd-full/SKILL.md` (new)

Mirror `commands/brainstorm-full.md` → `skills/ptp-brainstorm-full/SKILL.md`, retargeted brainstorm→PRD.

**Command (`commands/prd-full.md`)** — thin front door:
- Front matter: seam-free union of `/ptp:prd` and `/ptp:review-prd-full` in one flow.
- Inputs: epic selector (like `/ptp:prd`).
- **Outer preconditions (in order, abort-guaranteeing):**
  1. Resolve `codex.mode` per `ptp-codex-mode` — FIRST (the only guaranteed-abort): `required` +
     `codex` missing → STOP immediately, do no work (no PRD authored, no subagent spawned). `auto`/`off`
     → proceed (Phase B applies its own non-silent skip).
  2. Resolve the epic selector (the `ptp-prd` projection). Empty/no active epic → nothing-to-do exit
     without cutting a branch (the abort-precondition-before-branch rule).
  3. Run the `ptp-branch-guard` preamble (it writes the PRD).
- Delegates the two-phase orchestration to `ptp-prd-full`, passing the resolved epic, the original
  selector/request, and the resolved `codex.mode` decision.
- Model posture: no effort gate; both phases at `opus.high`; below-`opus.high` session → note a
  reminder, do not stop (same as `brainstorm-full`).
- Hard rules: Codex per `codex.mode` (only `required` hard-requires); prd-gate blocks Phase B; never
  archive; never auto-commit; never re-confirm scope between phases; no `openspec validate`; never
  re-resolve the epic in the skill.

**Skill (`skills/ptp-prd-full/SKILL.md`)** — substance, mirroring `ptp-brainstorm-full`:
- **Inputs:** resolved epic (and original selector), pre-resolved `codex.mode` decision. Does not
  re-resolve the branch guard, the mode, or the epic.
- **Phase A — author:** invoke `ptp-run-at-model` at `opus.high` to run `ptp-prd` over the resolved
  epic, writing `openspec/prds/<epic>-<slug>.md`. The `/ptp:prd` terminal STOP / next-step is suppressed
  — the outer flow continues to the prd-gate. The subagent's branch guard is a no-op (must not launch
  `ptp-branch-prep`).
- **prd-gate:** read `openspec/prds/<epic>-<slug>.md`. Present → Phase B. Missing → STOP (do not invoke
  `ptp-run-at-model` for Phase B); report Phase A failed to write the PRD; recommend `/ptp:prd <epic>`
  to debug, then `/ptp:review-prd-full <epic>`.
- **Phase B — review:** invoke `ptp-run-at-model` at `opus.high` to run `ptp-review-prd-full` over the
  resolved epic with the pre-resolved `codex.mode`. Relay its combined terminal state exactly.
- **Terminal report:** the five-row table (mirroring `ptp-brainstorm-full`): `BOTH PHASES DONE`,
  `PHASE 1 DONE — CODEX SKIPPED (mode=…)`, `ITERATION CAP REACHED`, `PHASE 2 ITERATION CAP REACHED`,
  prd-gate STOP; green → `/ptp:plan <change-id>`.
- **Multi-epic selector:** author → gate → review per epic in sequence.
- Hard rules mirror `ptp-brainstorm-full`: branch safety is the outer session's; `codex.mode`
  pre-resolved (don't re-invoke `ptp-codex-mode`); never re-allocate/re-resolve the epic; prd-gate
  blocks Phase B; never archive; never auto-commit; no `openspec validate`; relay terminal states
  accurately (don't collapse the mode-skip state); one `ptp-run-at-model` call per phase, sequential.

## 3. `README.md` + `.claude-plugin/plugin.json` + `.claude-plugin/marketplace.json`

- README: add `/ptp:review-prd-full` and `/ptp:prd-full` to the review/PRD-pipeline sections; add
  `ptp-review-prd-full` and `ptp-prd-full` to the Skills table; add a version-history row.
- `plugin.json` + `marketplace.json`: bump `version` in lockstep (`marketplace.json` carries the same
  version field; no command/skill enumeration — auto-discovered).

## Spec deltas

ADDED to the `review-prd` capability (created by slice 1): four requirements — `review-prd-full`
command, `ptp-review-prd-full` skill, `prd-full` command, `ptp-prd-full` skill — each with ≥1 scenario,
including the Phase-1-gates-Phase-2 gate, the mode-skip green state, the single combined marker write,
the prd-gate STOP, and the `required` + `codex` missing STOP.

## Dependency note

This slice consumes, unchanged: slice 1's `kind = prd` `ptp-review-loop` (both phases drive it) and
`ptp-review-prd` rubric (Phase 1's Superpowers pass), plus `ptp-prd` (Phase A), `ptp-codex-mode` (the
Codex gate), `ptp-run-at-model`, and the `ptp-prd` selector→epic projection. It must be applied/archived
**after** slice 1.

## Test / verification plan

- `npx -y openspec validate 0021_02_prd-full-orchestrators --strict` passes.
- Cross-read: `review-prd-full` drives `ptp-review-loop` `kind = prd` for both phases with
  `deferMarker = true` and writes exactly one combined marker to the slice-1 path; neither orchestrator
  runs `openspec validate`; `prd-full` gates Phase B on the PRD file; `required` + `codex` missing STOPs
  `prd-full` up front; terminal states match `review-plan-full` / `brainstorm-full`.

## Rollback plan

Pure additive docs/protocol change. Rollback = delete the two new command files and the two new skill
folders, revert README and the version bump. No data migration, no runtime state. Slice 1 is unaffected.
