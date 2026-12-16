# Tasks — 0021_01_prd-review-and-loop

## 1. Shared loop infrastructure: `kind = prd`

- [x] 1.1 Edit `skills/ptp-review-loop/SKILL.md` front-matter `description` and the **Inputs** table to
  list `kind ∈ {code, artifact, brainstorm, prd}`.
- [x] 1.2 Document the epic-scoped input variant: for `kind = prd` the caller passes a resolved **epic**
  and the **PRD file path** (`openspec/prds/<epic>-<slug>.md`) instead of a change folder; add the
  `kind = prd` caller-precondition line (caller resolves epic + PRD path; PRD-file existence is NOT an
  abort — a missing PRD is a Critical inside the review pass, like `kind = brainstorm`).
- [x] 1.3 Extend the **(b) Review pass** dispatch with `codex / prd` (the `codex-review-plan.md`
  closed-book protocol retargeted to the PRD file, **no** `openspec validate`) and `superpowers / prd`
  (the `ptp-review-prd` rubric inline over the PRD file).
- [x] 1.4 Extend the **(g) Fix pass** with `kind = prd` → minimal targeted edits to the PRD file, never
  regenerate via `/ptp:prd`; missing-PRD Critical has nothing to edit (cap backstop).
- [x] 1.5 Extend the **(h) Verify** step with `kind = prd` → run **NO** `openspec validate`; record
  `verify = N/A (PRD precedes any spec)`.
- [x] 1.6 Extend the **Stable finding key** section with `kind = prd` → artifact-style key,
  `artifact_filename = <epic>-<slug>.md`, missing-PRD sentinel `section_heading = "<missing file>"`.
- [x] 1.7 Extend the **Terminal states / DONE next-command** with `kind = prd` → `/ptp:plan <change-id>`.
- [x] 1.8 Extend the **Review-convergence marker** section: `kind ∈ {brainstorm, artifact, prd}` write a
  marker; for `kind = prd` the location is `openspec/prds/reviews/<epic>-<slug>.json` (created on
  demand), `kind` field `"prd"`, same atomic write-temp-then-rename protocol, same `deferMarker`
  contract and last-write-wins / intact-on-failure guarantees.
- [x] 1.9 Update the **Hard rules** to include `prd` in the marker-writing kinds (with its epic-scoped
  path) and to exclude `kind = prd` (alongside `kind = brainstorm`) from the "caller runs
  `openspec validate`" clause. Confirm no wording implies `code`/`artifact`/`brainstorm` changed.

## 2. New skill: `ptp-review-prd`

- [x] 2.1 Create `skills/ptp-review-prd/SKILL.md` with front matter mirroring `ptp-review-brainstorm`
  (read-only PRD-quality gate; edits nothing; no git/branch-guard/`openspec validate`; triggers no
  other command).
- [x] 2.2 Write the **Locating the PRD** section: reuse `ptp-prd`'s selector→epic projection and the
  `<slug>`-from-lowest-story rule (active + archived scan); empty-argument = every active epic;
  legacy/unprefixed id that cannot project to an epic is reported unsupported and skipped.
- [x] 2.3 Write the **rubric** (7 checks per design.md §1), the Critical/High/Medium/Low
  **classification**, and the PASS/WARN/FAIL **verdict**.
- [x] 2.4 Write the **deliberate NO `openspec validate`** section and the **Report + next step** section
  (single epic: findings → verdict → next step; all epics: summary table + per-non-PASS detail). PASS →
  `/ptp:plan <change-id>`; FAIL-missing-PRD → `/ptp:prd <epic>` first; WARN/FAIL otherwise →
  re-run `/ptp:prd <epic>`.
- [x] 2.5 Write the **Hard rules** (read-only; no git; no branch guard; no `openspec validate`; trigger
  no other ptp command).

## 3. New command: `/ptp:review-prd`

- [x] 3.1 Create `commands/review-prd.md` mirroring `commands/review-brainstorm.md`: thin front door,
  read-only (no branch guard), runs at `opus.high` via `ptp-run-at-model`, delegates to `ptp-review-prd`.
- [x] 3.2 State the outer abort-precondition (selector disambiguation STOP) and the empty-argument
  review-all-active-epics default; the PRD-existence check is inside the rubric, not an outer abort.
- [x] 3.3 Write the **Hard rules** (read-only; no `ptp-branch-guard` / `ptp-branch-prep`; no
  `openspec validate`; report-don't-fix → re-run `/ptp:prd`; advisory; trigger no other command).

## 4. New command: `/ptp:codex-review-prd`

- [x] 4.1 Create `commands/codex-review-prd.md` mirroring `commands/codex-review-plan.md`, retargeted to
  the PRD file and **dropping** the `openspec validate` step (note the divergence explicitly).
- [x] 4.2 State preconditions (`codex --version` STOP if missing; resolve PRD via `ptp-prd` projection;
  missing PRD is a finding in the prompt, not an abort) and the closed-book contract (caller reads PRD,
  builds ONE stdin prompt, `codex exec -s read-only`, Codex runs no commands) with the PRD rubric as the
  audit instructions ending in one `VERDICT:` line.
- [x] 4.3 Write the **Hard rules** (only reviews/displays — NEVER fixes; PRD only; Codex runs no
  commands; never writable/bypassed sandbox; never invoke `/ptp:plan` or `/ptp:prd`).

## 5. New command: `/ptp:codex-review-prd-loop`

- [x] 5.1 Create `commands/codex-review-prd-loop.md` mirroring `commands/codex-review-plan-loop.md`,
  retargeted to `kind = prd`: epic selector, drive the loop once per resolved epic.
- [x] 5.2 Include the **Branch safety** preamble (`ptp-branch-guard`; it edits the PRD), the outer
  abort-preconditions (`codex --version` STOP; selector disambiguation STOP; PRD-existence is NOT an
  abort), and the `ptp-run-at-model` at `opus.high` wrapper invoking `ptp-review-loop` with
  `kind = prd, reviewer = codex` and the resolved epic + PRD path.
- [x] 5.3 Document the standalone-run marker write to `openspec/prds/reviews/<epic>-<slug>.json`.
- [x] 5.4 Write the **Hard rules** (retargeted from `codex-review-plan-loop`: no `/ptp:apply`, no
  archive, no auto-commit, never fix unconfirmed, don't count manual-check/test-only findings, never
  regenerate the PRD via `/ptp:prd`, **no `openspec validate`**, Codex read-only over stdin only, cap
  from `review.maxIterations` default 5).

## 6. Spec deltas

- [x] 6.1 Create `specs/review-prd/spec.md` (`## ADDED Requirements`) with requirements for:
  the `/ptp:review-prd` command + `ptp-review-prd` skill (epic-scoped, read-only, no validate,
  PASS/WARN/FAIL, missing-PRD Critical), `/ptp:codex-review-prd` (closed-book, read-only, never fixes,
  no validate), and `/ptp:codex-review-prd-loop` (drives `ptp-review-loop` `kind = prd, reviewer = codex`,
  branch guard, epic-scoped marker). Each requirement has ≥1 `#### Scenario:`.
- [x] 6.2 Create `specs/review-loop/spec.md` (`## MODIFIED Requirements`) re-stating the
  "Review-loop supports a brainstorm kind" requirement extended to also support `kind = prd`
  (epic-scoped target, no validate, artifact-style key on the PRD basename, DONE → `/ptp:plan`), and the
  marker requirement extended so `kind = prd` writes `openspec/prds/reviews/<epic>-<slug>.json`. Include
  scenarios for prd dispatch, prd N/A verify, prd epic-scoped marker, and existing-kinds-unaffected.

## 7. Docs + registration

- [x] 7.1 Update `README.md`: describe the three new PRD-review commands (Step 4 review section), add
  `ptp-review-prd` to the Skills table, note the `ptp-review-loop` `kind = prd` extension, add a
  version-history row.
- [x] 7.2 Bump `version` in `.claude-plugin/plugin.json` (and `.claude-plugin/marketplace.json` if it
  carries a version) — no command/skill enumeration to update (auto-discovered).

## 8. Verification

- [x] 8.1 Run `npx -y openspec validate 0021_01_prd-review-and-loop --strict` and confirm it passes.
- [x] 8.2 Cross-read check: every kind-enumerating location in `skills/ptp-review-loop/SKILL.md` lists
  `prd`; the three commands mirror their analogues; no PRD command runs `openspec validate`; the
  epic-scoped marker path is consistent everywhere (`openspec/prds/reviews/<epic>-<slug>.json`). Maps to
  the `## Success criteria` in `proposal.md`.
