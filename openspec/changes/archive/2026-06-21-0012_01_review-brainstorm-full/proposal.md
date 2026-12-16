# Proposal — 0012_01_review-brainstorm-full

## Why

The ptp review family has a **dual-reviewer (Superpowers + Codex) `-full` variant** for code review
(`/ptp:review-full`) and for artifact review (`/ptp:review-plan-full`), but the just-shipped
brainstorm-quality gate `/ptp:review-brainstorm` has **only a single (Superpowers) reviewer**. There
is no way to get an independent Codex second opinion on a change's `brainstorm.md` before it is
transcribed into OpenSpec artifacts. This change adds the missing dual-reviewer variant
`/ptp:review-brainstorm-full`, exactly parallel to how `/ptp:review-plan-full` extends
`/ptp:review-plan` and `/ptp:review-full` extends `/ptp:review`.

The design must reconcile a tension: the existing `-full` commands are **inline-fixing convergence
loops**, but `/ptp:review-brainstorm` is **deliberately report-only** (it never hand-edits the
brainstorm; on a non-pass it tells the user to re-run `/ptp:brainstorm`). This change keeps the
brainstorm `-full` **report-only** — both reviewers run once and emit a combined verdict, nobody
edits the brainstorm — so the new command stays internally consistent with the shipped
`/ptp:review-brainstorm` contract rather than silently inventing a brainstorm "fix" loop.

## What Changes

- Add a new skill `skills/ptp-review-brainstorm-full/SKILL.md` that owns the **dual-reviewer
  report-only** brainstorm-review contract: Phase 1 Superpowers brainstorm review (composing the
  existing `ptp-review-brainstorm` rubric), a Phase-1-gates-Phase-2 gate, Phase 2 Codex closed-book
  read-only brainstorm review (no `openspec validate`), and a combined verdict.
- Add a thin, read-only `/ptp:review-brainstorm-full` command
  (`commands/review-brainstorm-full.md`) that runs the outer abort-preconditions (selector
  disambiguation that STOPs; `codex.mode` resolution per `ptp-codex-mode`, including the
  `required`+missing-codex STOP), then invokes the dual-reviewer work at `opus.high` via
  `ptp-run-at-model`, delegating the substance to the `ptp-review-brainstorm-full` skill.
- Register both in `README.md` in **four** places: a Step 1 — Brainstorm entry, the Step 4 — Review
  family blurb's `-full`-orchestrator count (`two` → `three`, with the read-only nuance that this new
  `-full` does not write), a Quick-reference-card line, and a `ptp-review-brainstorm-full` Skills-table
  row.
- Bump the plugin version `0.1.22 → 0.1.23` in BOTH `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json`.
- Extend the existing `review-brainstorm` capability spec with **ADDED** requirements for the
  `-full` command and its backing skill (`specs/review-brainstorm/spec.md`) — additive only; the
  shipped report-only command/skill requirements are unchanged.

## Context

This repository is the source of the `ptp` Claude Code plugin. Its commands are thin markdown files
under `commands/`; substantial methodology lives in `skills/<name>/SKILL.md`. The established
convention for a command-backed-by-a-skill is `commands/config.md` + `skills/ptp-config/SKILL.md`:
the command holds frontmatter + a short body + `## Hard rules`, and the skill holds the full
contract. This change follows that split.

The model for the *structure* is `commands/review-plan-full.md` / `commands/review-full.md` — a
two-phase orchestration (Phase 1 Superpowers → gate → Phase 2 Codex), mode-gated per the
`ptp-codex-mode` skill, run whole via `ptp-run-at-model` at `opus.high`, with the mode-skip terminal
state `PHASE 1 DONE — CODEX SKIPPED (mode=…)`. The model for the *target and report-only posture* is
the just-shipped `/ptp:review-brainstorm` + `skills/ptp-review-brainstorm/SKILL.md`: it reviews a
change's `brainstorm.md` (change-scoped preferred, deterministic general fallback), applies a
brainstorm-specific rubric, classifies Critical/High/Medium/Low, assigns PASS/WARN/FAIL, runs **no
`openspec validate`**, and never hand-edits the brainstorm.

The Codex phase reuses the closed-book mechanics from `commands/codex-review-plan.md`: the caller
reads the brainstorm (and context), inlines it into one self-contained prompt with the brainstorm
rubric as audit instructions, and pipes it to `codex exec -s read-only` over stdin — Codex runs no
commands — **minus** the `openspec validate` step (a brainstorm precedes any spec; nothing to
validate).

The repo keeps a command + its backing skill in **one** capability (the shipped `review-brainstorm`
capability already holds two requirements — the command and the shared skill). This change adds the
`-full` command + skill as additive requirements in that same capability.

## Goals

- A user can run `/ptp:review-brainstorm-full <change-selector>` and get a **dual-reviewer**
  (Superpowers + Codex) report-only audit of the relevant `brainstorm.md`, with a per-reviewer
  PASS/WARN/FAIL verdict and a combined terminal state.
- The Codex phase is **mode-gated per `ptp-codex-mode`**: `required`+missing-codex STOPs;
  `auto`+missing-codex or `off` skips Codex, runs Superpowers-only, and reports the non-silent
  `Codex phase skipped (mode=…)` line — terminating in the green `PHASE 1 DONE — CODEX SKIPPED
  (mode=…)` when Superpowers PASSed, or in `REVIEW FINDINGS — REVISE BRAINSTORM` when Superpowers
  returned WARN/FAIL (the green mode-skip state is never reported over a Superpowers non-pass).
- The `ptp-review-brainstorm-full` skill is the single source of truth for the dual-reviewer
  brainstorm-review contract; the command is a thin wrapper that delegates to it.
- The dual-reviewer work runs at `opus.high` via `ptp-run-at-model`; the command runs no branch
  guard (read-only).
- The command is strictly **read-only**: it edits nothing (including the brainstorm), runs no git,
  runs no `openspec validate`, and triggers no other ptp command. It recommends the next step
  (`/ptp:plan <id>` on either green state — `BOTH REVIEWERS PASS` or `PHASE 1 DONE — CODEX SKIPPED
  (mode=…)`; re-run `/ptp:brainstorm <id>` to revise on any non-pass).
- README documents `/ptp:review-brainstorm-full` and the `ptp-review-brainstorm-full` skill in all
  four places, with the `-full`-orchestrator count and read-only nuance kept accurate.
- Both manifests read `0.1.23` after the bump.

## Non-goals

- **No inline fixing / no convergence loop.** Unlike `/ptp:review-full` and
  `/ptp:review-plan-full`, this command does NOT hand-edit the brainstorm and does NOT loop to zero
  findings. It runs each reviewer once and reports. There is therefore **no iteration cap**, no
  `review.maxIterations`, and no `ITERATION CAP REACHED` / `PHASE 2 ITERATION CAP REACHED` state.
  This is the deliberate divergence from the inline-fix `-full` siblings, stated explicitly so a
  maintainer does not wire a fix loop in.
- **No `openspec validate` step** — a brainstorm precedes any proposal/spec, so there is nothing to
  validate (the same deliberate omission as `/ptp:review-brainstorm`, stated explicitly).
- **Not modifying the shipped `/ptp:review-brainstorm` command or skill, or the `ptp-review-loop`
  skill.** This change does not change the report-only contract of the single-reviewer command, and
  does not add a `brainstorm` kind to the shared loop skill (a report-only flow does not loop). If
  the report-only contract ever needs to change, that is a separate change.
- **Not editing or fixing the brainstorm.** The command reports; the user revises by re-running
  `/ptp:brainstorm`.
- No new config keys (`codex.mode` and the existing config are reused as-is), no git operations, no
  enforcement that blocks `/ptp:plan` — the gate is advisory.

## Alternatives considered

- **Option A — Report-only dual-reviewer (two sequential review passes + combined verdict)
  (CHOSEN).** Mirrors the `-full` structure (two phases, Phase-1-gates-Phase-2, `ptp-codex-mode`
  gating, `ptp-run-at-model` at `opus.high`, the mode-skip terminal vocabulary) and the
  `codex-review-plan` closed-book mechanics, but drops the inline-fix loop. Honors the request (one
  command + one dedicated skill + version bump), preserves the shipped `/ptp:review-brainstorm`
  report-only contract, and is purely additive and read-only — the lowest-risk shape.
- **Option B — Inline-fix dual-reviewer loop (force brainstorm review into the `-full` loop mold)
  (REJECTED).** Add a `brainstorm` kind to `ptp-review-loop` and hand-edit the brainstorm in a
  convergence loop. **Directly contradicts** the shipped `/ptp:review-brainstorm` contract ("never
  hand-edit the brainstorm; revise via `/ptp:brainstorm`"), forces a change into the shared loop
  skill (blast radius into the other three `-loop` commands), and over-reaches the request. If the
  report-only contract needs changing, that is a separate change.
- **Option C — Thin alias that chains `/ptp:review-brainstorm` then a Codex pass, no dedicated skill
  (REJECTED).** Violates two repo invariants: the user explicitly asked for BOTH a command and a
  skill, and ptp commands do not trigger other ptp commands (the `-full` orchestrators invoke shared
  *skills*, they don't chain *commands*). Leaves no skill to own the dual-reviewer contract, breaking
  the thin-command ↔ dedicated-skill convention.

## Design

See `design.md` for the full control flow. In brief:

**`skills/ptp-review-brainstorm-full/SKILL.md` (new — the substance).** Owns the dual-reviewer
report-only brainstorm-review contract. **Phase 1 — Superpowers:** defer the locate-the-brainstorm
rule, rubric, Critical/High/Medium/Low classification, and PASS/WARN/FAIL verdict to the existing
`ptp-review-brainstorm` skill (compose, don't re-author); report-only. **Gate:** Phase 1 must yield a
usable verdict on a **located** brainstorm (so a thin-brainstorm WARN/FAIL does not block the second
opinion, but a **missing** brainstorm — the Critical "no brainstorm to review" FAIL — **skips Phase
2**, since there is nothing for Codex to review). **Phase 2 — Codex:** mode-gated per `ptp-codex-mode`;
closed-book per `codex-review-plan.md` retargeted to the brainstorm and its rubric, **no `openspec
validate`**; Codex emits `VERDICT: PASS|WARN|FAIL`. **Combined verdict + report:** per-reviewer
verdicts → one combined terminal state, evaluated **`REVIEW FINDINGS — REVISE BRAINSTORM` first** (any
reviewer WARN/FAIL, including a Superpowers WARN/FAIL when Codex was mode-skipped), then `BOTH
REVIEWERS PASS` (both PASS), then `PHASE 1 DONE — CODEX SKIPPED (mode=…)` (Superpowers **PASS** + Codex
mode-skipped) — so a Superpowers non-pass is never masked green; the non-silent `Codex phase skipped
(mode=…)` line on a skip; and the next-step recommendation (`/ptp:plan <id>` on either green state).
Never hand-edits the brainstorm. Single-change report = per-reviewer findings +
combined verdict + next step; multi-change/empty-arg = summary table then per-non-PASS detail.

**`commands/review-brainstorm-full.md` (new, thin).** Frontmatter `description` + `argument-hint`
(change selector). Body: read-only / no-branch-guard statement; the outer abort-preconditions
(selector disambiguation that STOPs; `codex.mode` resolution per `ptp-codex-mode`, including the
`required`+missing-codex STOP); then invoke `ptp-run-at-model` at `opus.high` with the work being
"run the `ptp-review-brainstorm-full` skill over the resolved scope," passing the resolved `codex.mode`
decision. `## Hard rules` — read-only, no validate, no inline fixing, triggers no other ptp command,
Codex only via `codex exec -s read-only` over stdin.

**`README.md`.** Four edits: Step 1 entry, Step 4 family-blurb count (`two` → `three` `-full`
orchestrators, with the read-only nuance), Quick-reference card, Skills table.

**Manifests.** `0.1.22 → 0.1.23` in both files, in lockstep.

## Risks & edge cases

- **`codex.mode = required` and `codex` missing** → STOP in the outer preconditions with the
  install-or-change-mode message (no subagent spawned), exactly as `/ptp:review-plan-full` does.
- **`codex.mode = auto` and `codex` missing, or `codex.mode = off`** → skip Phase 2, run
  Superpowers-only, report the non-silent `Codex phase skipped (mode=…)` line, and terminate in the
  green-class `PHASE 1 DONE — CODEX SKIPPED (mode=…)` **when Superpowers PASSed** (when Superpowers
  returned WARN/FAIL, the combined state is `REVIEW FINDINGS — REVISE BRAINSTORM` instead — see the
  Superpowers-non-pass case below).
- **No brainstorm file for a named change** → Phase 1 (via `ptp-review-brainstorm`) records the
  Critical "no brainstorm to review" finding and FAIL; **Phase 2 is skipped** (there is no brainstorm
  text for Codex to second-opinion), and the combined state is `REVIEW FINDINGS — REVISE BRAINSTORM`
  recommending `/ptp:brainstorm <id>` first. This Phase-2 skip is caused by the missing brainstorm,
  reported distinctly from a `codex.mode` mode-skip. (The locate/missing-file rule is the existing
  skill's; this skill does not re-author it.)
- **Superpowers WARN/FAIL with Codex mode-skipped** → the combined state is `REVIEW FINDINGS — REVISE
  BRAINSTORM` (non-green), **not** the green `PHASE 1 DONE — CODEX SKIPPED (mode=…)`: the green
  mode-skip state requires Superpowers PASS. The `Codex phase skipped (mode=…)` line is still reported,
  but a Superpowers non-pass is never masked as green (`REVIEW FINDINGS` has precedence).
- **Brainstorm exists but is thin (WARN/FAIL)** → Phase 1 yields a usable verdict, so Phase 2 still
  runs to give the independent Codex opinion; the combined state is `REVIEW FINDINGS — REVISE
  BRAINSTORM`.
- **Reviewers disagree (one PASS, one WARN/FAIL)** → any non-pass yields `REVIEW FINDINGS — REVISE
  BRAINSTORM`; both per-reviewer verdicts are reported so the user sees the disagreement.
- **Multi-change / empty-argument selector** → one `ptp-run-at-model` subagent handles the whole
  per-change pass; report a summary table then per-non-PASS detail (mirroring `ptp-review-brainstorm`).
- **Branch-guard confusion** → none: read-only command runs no branch guard, like the other
  read-only reviewers and `/ptp:status`.
- **Tempting-but-wrong inline fix** → the skill states explicitly that it never hand-edits the
  brainstorm and runs no fix loop, paralleling the no-`openspec validate` omission note, so a
  maintainer does not "restore" a fix loop that would contradict the sibling command.
- **README count drift** → a tasks.md step asserts the Step 4 blurb reads `three` `-full`
  orchestrators with the read-only nuance, and that no stale `two`-`-full` framing remains; a
  manifest step asserts both manifests read `0.1.23` and no `0.1.22` remains.

## Impact

- Affected spec capability: the existing `review-brainstorm` capability, extended with ADDED
  requirements (spec delta in this change's `specs/review-brainstorm/spec.md`). No existing
  requirement is modified.
- Backwards compatibility: N/A — pre-production; purely additive (new command + new skill). No
  existing command or skill changes behavior; the shipped `/ptp:review-brainstorm` is untouched.
- Telemetry / docs / migration: README gains `/ptp:review-brainstorm-full` entries (Step 1 area,
  Quick-reference card, Skills table) and its Step 4 review-family `-full`-orchestrator count is
  bumped `two` → `three` with the read-only nuance; no telemetry; no migration. Command
  auto-discovery is unchanged (the plugin discovers `commands/*.md`; the `.claude-plugin` manifests
  do not enumerate commands, so only the version field changes there).

## Success criteria

- `/ptp:review-brainstorm-full` exists, is read-only, runs no branch guard, and delegates its
  dual-reviewer work to the `ptp-review-brainstorm-full` skill via `ptp-run-at-model` at `opus.high`.
- The command resolves `codex.mode` per `ptp-codex-mode` and applies its decision contract:
  `required`+missing-codex STOPs in the outer preconditions; `auto`+missing-codex and `off` skip
  Phase 2, run Superpowers-only, report `Codex phase skipped (mode=…)`, and terminate in
  `PHASE 1 DONE — CODEX SKIPPED (mode=…)` when Superpowers PASSed (or `REVIEW FINDINGS — REVISE
  BRAINSTORM` when Superpowers returned WARN/FAIL — the green mode-skip state never masks a
  Superpowers non-pass).
- `skills/ptp-review-brainstorm-full/SKILL.md` composes Phase 1 (Superpowers via the
  `ptp-review-brainstorm` rubric), gates Phase 2 on a **located** brainstorm (a missing brainstorm
  skips Phase 2 and yields `REVIEW FINDINGS — REVISE BRAINSTORM`), runs Phase 2 (Codex closed-book
  read-only, no `openspec validate`), and emits a combined verdict with `REVIEW FINDINGS — REVISE
  BRAINSTORM` taking precedence (so a Superpowers WARN/FAIL is never masked green): `REVIEW FINDINGS —
  REVISE BRAINSTORM` (any reviewer WARN/FAIL) / `BOTH REVIEWERS PASS` (both PASS) / `PHASE 1 DONE —
  CODEX SKIPPED (mode=…)` (Superpowers PASS + Codex mode-skipped).
- The skill explicitly states it runs **no inline fix loop** (no iteration cap) and **no `openspec
  validate`**, and never hand-edits the brainstorm.
- The command edits nothing, runs no git, and triggers no other ptp command; it recommends
  `/ptp:plan <id>` on either green state (`BOTH REVIEWERS PASS` or `PHASE 1 DONE — CODEX SKIPPED
  (mode=…)`, both of which mean Superpowers PASSed) and re-running `/ptp:brainstorm <id>` on any
  non-pass.
- README documents `/ptp:review-brainstorm-full` and the `ptp-review-brainstorm-full` skill in all
  four places, and the Step 4 review-family blurb reads `three` `-full` orchestrators with the
  read-only nuance (no stale `two` count remains).
- Both `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` read `0.1.23`.
- `npx -y openspec validate 0012_01_review-brainstorm-full --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0012_01_review-brainstorm-full\brainstorm.md`
- Structure model: `commands/review-plan-full.md`, `commands/review-full.md`
- Target + report-only model: `commands/review-brainstorm.md` + `skills/ptp-review-brainstorm/SKILL.md`
- Codex mechanics model: `commands/codex-review-plan.md`
- Mode-gating: `skills/ptp-codex-mode/SKILL.md`
- Pattern reference (thin command + skill): `commands/config.md` + `skills/ptp-config/SKILL.md`
