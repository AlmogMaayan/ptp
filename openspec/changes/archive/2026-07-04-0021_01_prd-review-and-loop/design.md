# Design — 0021_01_prd-review-and-loop

This is a docs/protocol change (Markdown command + skill files), no executable code. The "design" is
the precise contract for each new/modified file, grounded in the existing review families.

## 1. `commands/review-prd.md` (new) + `skills/ptp-review-prd/SKILL.md` (new)

Mirror `commands/review-brainstorm.md` → `skills/ptp-review-brainstorm/SKILL.md` (thin command,
substance in skill), retargeted to the **epic PRD**.

**Command (`commands/review-prd.md`):**
- Front matter: `description` (read-only single-pass Superpowers PRD-quality gate, no `openspec validate`);
  `argument-hint` = epic selector, optional, omit = all active epics' PRDs.
- Read-only: **no** branch guard. Work runs at `opus.high` via `ptp-run-at-model` (one foreground
  `opus` subagent that performs the rubric → classify → verdict → report, editing nothing).
- Outer abort-precondition: selector disambiguation that must STOP and ask the user. Empty-argument
  review-all-active-epics default preserved. The PRD-file existence check is **inside** the rubric (a
  missing PRD is Critical), not an outer abort — mirroring `review-brainstorm.md`.
- Delegates rubric/classification/verdict/report + the selector→epic projection to `ptp-review-prd`.
  Keep the command thin (the `config.md` → `ptp-config` split).
- Hard rules: read-only; no branch guard / no `ptp-branch-prep`; **no** `openspec validate`; report,
  don't fix (re-run `/ptp:prd` to revise); advisory (does not block `/ptp:plan`); trigger no other ptp
  command (recommend in text — PASS → `/ptp:plan <change-id>`; WARN/FAIL → `/ptp:prd`).

**Skill (`skills/ptp-review-prd/SKILL.md`):** the single source of truth, retargeted from
`ptp-review-brainstorm`:
- **Locating the PRD.** Reuse `ptp-prd`'s selector→epic projection and `<slug>`-from-lowest-story rule
  (scanning active + archived changes) to resolve `openspec/prds/<epic>-<slug>.md`. Empty-argument =
  every active epic. A legacy/unprefixed id that cannot project to an epic is reported unsupported and
  skipped (per `ptp-prd`).
- **Rubric** (retargeted to the PRD schema authored by `ptp-prd`):

  | # | Check | Worst severity |
  |---|-------|----------------|
  | 1 | PRD file exists & non-placeholder | Critical (missing) / High (placeholder) |
  | 2 | All schema sections present & non-placeholder (Problem/Why, Goals, Non-goals, Scope, Users/Stakeholders, Requirements, Acceptance criteria, Dependencies, Risks, Open questions) | High (required section missing/empty) |
  | 3 | Requirements split into functional + non-functional and trace to Goals | Medium |
  | 4 | Acceptance criteria are specific & testable | High (vague/uncheckable) / Medium (thin) |
  | 5 | Scope vs Non-goals are consistent (no contradiction) | Medium |
  | 6 | Goals are measurable outcomes (not restated headings) | Medium |
  | 7 | Dependencies / Risks / Open questions are real content, not placeholders | Medium |

- **Classification** (shared vocabulary): Critical = PRD missing entirely; High = a required section
  missing/empty, vague/uncheckable acceptance criteria, unusable handoff; Medium = shallow content,
  untraced requirements, scope/non-goal inconsistency; Low = nits.
- **Verdict:** PASS (no Critical/High) / WARN (High, no Critical) / FAIL (any Critical) — same as the
  other gates.
- **Deliberate NO `openspec validate`** — stated explicitly (a PRD precedes any proposal/spec), so a
  maintainer does not "fix" the skill by adding a validate call.
- **Report + next step:** single epic → findings by severity → verdict → next step (PASS →
  `/ptp:plan <change-id>`; FAIL-missing-PRD → author via `/ptp:prd <epic>` first; WARN/FAIL otherwise →
  re-run `/ptp:prd <epic>`). All epics → summary table + detail per non-PASS epic.
- **Hard rules:** read-only; no git; no branch guard; no `openspec validate`; trigger no other command.

## 2. `commands/codex-review-prd.md` (new)

Mirror `commands/codex-review-plan.md` exactly, retargeted to the PRD and **dropping** the
`openspec validate` step (a PRD precedes any spec):
- Front matter: Codex single-pass closed-book PRD review, read-only.
- Inputs: epic selector (omit = audit all active epics' PRDs), resolved via the `ptp-prd` projection.
- Preconditions: `codex --version` on PATH (STOP if missing); resolve the PRD file (missing PRD is a
  finding surfaced in the prompt, not an abort).
- Read-only run at `opus.high` via `ptp-run-at-model`. The closed-book contract is identical to
  `codex-review-plan.md` (caller reads the PRD, builds ONE self-contained prompt, pipes to
  `codex exec -s read-only` over stdin, Codex runs no commands) — **except** there is no
  `openspec validate` to inline (note this explicitly). The audit instructions carry the PRD rubric
  (schema completeness, testable acceptance criteria, requirement→goal tracing, scope/non-goal
  consistency) and end with one `VERDICT: PASS|WARN|FAIL` line.
- Hard rules: only reviews & displays — NEVER fixes; reviews the PRD only; Codex runs no commands;
  never a writable/bypassed sandbox; never invokes `/ptp:plan` or `/ptp:prd`.

## 3. `commands/codex-review-prd-loop.md` (new)

Mirror `commands/codex-review-plan-loop.md`, retargeted to `kind = prd`:
- Front matter: Codex PRD-review inline-fix loop to convergence (default cap 5; requires `codex`).
- Inputs: epic selector. Resolve to epics in the outer session; drive the loop **once per epic**.
- **Branch safety:** runs the `ptp-branch-guard` preamble (it edits the PRD inline).
- Preconditions (outer, abort-guaranteeing): `codex --version` (STOP if missing); selector
  disambiguation that STOPs. The PRD-file existence is **not** an abort — a missing PRD is an unfixable
  Critical inside the loop (cap backstop).
- Work runs at `opus.high` via `ptp-run-at-model`; the subagent invokes `ptp-review-loop` with
  `kind = prd`, `reviewer = codex`, and the resolved epic + PRD path.
- **Marker:** standalone run → writes `openspec/prds/reviews/<epic>-<slug>.json`.
- Hard rules: copy `codex-review-plan-loop.md`'s set, retargeted — no `/ptp:apply`, no archive, no
  auto-commit, never fix an unconfirmed finding, don't count manual-check/test-only findings, never
  regenerate the PRD via `/ptp:prd`, **no `openspec validate`** (the one divergence from
  `codex-review-plan-loop`), Codex over stdin read-only only, cap from `review.maxIterations` (default 5).

## 4. `skills/ptp-review-loop/SKILL.md` (modified) — add `kind = prd`

Add `prd` everywhere the skill enumerates kinds, parallel to `brainstorm`:

- **Description / Inputs table:** `kind ∈ {code, artifact, brainstorm, prd}`.
- **Inputs — change-id row / epic-scoped variant:** document that for `kind = prd` the caller passes a
  resolved **epic** and the **PRD file path** (`openspec/prds/<epic>-<slug>.md`) in place of a change
  folder; everything else (reviewer, iteration semantics) is unchanged.
- **Caller precondition list:** `kind = prd` → caller resolves the epic + PRD path; PRD-file existence
  is NOT an abort (a missing PRD is a Critical inside the review pass, like `kind = brainstorm`).
- **(b) Review pass dispatch:** add `codex / prd` → run the `codex-review-plan.md` closed-book protocol
  retargeted to the PRD file with **no** `openspec validate`. Add `superpowers / prd` → run the
  `ptp-review-prd` rubric inline over the PRD file (used by slice 2's orchestrator; documented now so
  the kind is complete).
- **(g) Fix pass:** `kind = prd` → minimal targeted edits to the PRD file; never regenerate via
  `/ptp:prd`. Missing-PRD Critical has nothing to edit (cap backstop).
- **(h) Verify:** `kind = prd` → N/A, run **NO** `openspec validate`; record
  `verify = N/A (PRD precedes any spec)`.
- **Stable finding key:** `kind = prd` → artifact-style key with `artifact_filename = <epic>-<slug>.md`;
  missing-PRD sentinel `section_heading = "<missing file>"`.
- **Terminal DONE next-command:** `kind = prd` → `/ptp:plan <change-id>`.
- **Review-convergence marker:** `kind ∈ {brainstorm, artifact, prd}` write a marker. For
  `kind = prd` the location is **`openspec/prds/reviews/<epic>-<slug>.json`** (NOT
  `openspec/changes/<id>/reviews/`, since PRDs are epic-scoped); `kind` field = `"prd"`; same atomic
  write-temp-then-rename protocol, same `deferMarker` contract, same last-write-wins / intact-on-failure
  guarantees. The `reviews/` subfolder under `openspec/prds/` is created on demand.
- **Hard rules:** extend the marker-kinds rule to include `prd` with its epic-scoped path; extend the
  "caller runs `openspec validate`… never for `kind = brainstorm`" clause to also exclude `kind = prd`.

## 5. `README.md` + `.claude-plugin/plugin.json`

- README: add a PRD-review bullet group under Step 4 (or a dedicated PRD-review note) describing the
  three new commands; add `ptp-review-prd` to the Skills table; note the `ptp-review-loop` `kind = prd`
  extension; add a version-history row.
- `plugin.json`: bump `version` (it does not enumerate commands/skills — those are auto-discovered).

## Spec deltas

- **New capability `review-prd`** — requirements for the three commands and the `ptp-review-prd` skill.
- **MODIFIED `review-loop`** — a `kind = prd` requirement (parallel to the brainstorm-kind requirement)
  and a MODIFIED marker requirement documenting the epic-scoped PRD marker location. The existing
  `review-loop` requirements (iteration cap, brainstorm kind, change-scoped marker for brainstorm/plan)
  remain in force.

## Test / verification plan

- `npx -y openspec validate 0021_01_prd-review-and-loop --strict` passes.
- Manual cross-read: every place `ptp-review-loop` lists kinds also lists `prd`; the three commands
  mirror their analogues; no command claims to run `openspec validate` on a PRD.

## Rollback plan

Pure additive docs/protocol change. Rollback = delete the three new command files, the
`skills/ptp-review-prd/` folder, revert `skills/ptp-review-loop/SKILL.md`, README, and the version
bump. No data migration, no runtime state.
