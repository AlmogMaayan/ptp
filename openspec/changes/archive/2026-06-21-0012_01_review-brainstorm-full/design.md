# Design — 0012_01_review-brainstorm-full

## Component map

```
/ptp:review-brainstorm-full  (commands/review-brainstorm-full.md, thin)
      │  outer abort-preconditions:
      │    - selector disambiguation that STOPs and asks (subagent is non-interactive)
      │    - resolve codex.mode per ptp-codex-mode; required + codex-missing → STOP
      │  read-only → runs NO branch guard
      │  invokes ptp-run-at-model at opus.high (passing the resolved codex.mode decision)
      ▼
ptp-run-at-model  (existing skill)
      │  spawns ONE foreground opus subagent (high effort directive), read-only → no branch guard
      ▼
ptp-review-brainstorm-full  (skills/ptp-review-brainstorm-full/SKILL.md, the substance)
      │
      ├── Phase 1 — Superpowers brainstorm review
      │     defer to ptp-review-brainstorm skill: locate → rubric → classify → PASS/WARN/FAIL
      │     (report-only; never hand-edits)
      │
      ├── Gate: was a brainstorm located and reviewed?
      │     yes (PASS/WARN/FAIL) → Phase 2 ;  no brainstorm → skip Phase 2 → REVIEW FINDINGS
      │
      ├── Phase 2 — Codex brainstorm review   (mode-gated per ptp-codex-mode)
      │     closed-book (codex-review-plan mechanics, retargeted to the brainstorm + its rubric)
      │     NO openspec validate ;  Codex emits VERDICT: PASS|WARN|FAIL
      │     skip per mode → report `Codex phase skipped (mode=…)`
      │
      └── Combined verdict + report (never hand-edits the brainstorm)
            BOTH REVIEWERS PASS
            PHASE 1 DONE — CODEX SKIPPED (mode=…)
            REVIEW FINDINGS — REVISE BRAINSTORM
```

This composes three existing pieces rather than re-authoring them: the **structure** of
`commands/review-plan-full.md` (two-phase, mode-gated, `ptp-run-at-model` at `opus.high`), the
**Phase 1 substance** of `skills/ptp-review-brainstorm/SKILL.md` (locate + rubric + classify +
verdict, report-only, no validate), and the **Codex mechanics** of `commands/codex-review-plan.md`
(closed-book, caller inlines text, stdin, `-s read-only`, Codex runs nothing). The
`commands/config.md` → `skills/ptp-config/SKILL.md` thin-command split keeps the command a front
door and the skill the single source of truth.

## The resolved tension: report-only, NOT a fix loop

`-full` elsewhere means "run both reviewers as inline-fixing convergence loops"
(`review-full`, `review-plan-full` both drive `ptp-review-loop` with a fix pass + iteration cap). The
shipped `/ptp:review-brainstorm` is **deliberately report-only** — it never hand-edits the brainstorm;
on a non-pass it tells the user to re-run `/ptp:brainstorm`.

This change resolves the tension in favor of **report-only** to stay internally consistent with the
shipped `/ptp:review-brainstorm`: `/ptp:review-brainstorm-full` runs each reviewer **once** and emits
a **combined verdict** — it does **not** loop, does **not** count findings to zero, and does **not**
edit the brainstorm. Consequences, stated explicitly in the skill so a maintainer does not "restore"
loop machinery that would contradict the sibling command:

- **No iteration cap.** There is no `review.maxIterations`, no `ITERATION CAP REACHED`, and no
  `PHASE 2 ITERATION CAP REACHED` terminal state — those belong to fix loops.
- **No `ptp-review-loop` involvement.** This skill does **not** invoke `ptp-review-loop` and does
  **not** add a `brainstorm` kind to it. The shared loop skill is untouched.
- **No inline fixing.** Neither phase edits the brainstorm. Findings are reported; the user revises by
  re-running `/ptp:brainstorm`.

What *is* reused from the `-full` family is its **orchestration shape and vocabulary** where it
genuinely applies: two phases with Phase 1 gating Phase 2, `ptp-codex-mode` gating of the Codex
phase, the whole orchestration wrapped via `ptp-run-at-model` at `opus.high`, and the mode-skip
terminal state `PHASE 1 DONE — CODEX SKIPPED (mode=…)` with its non-silent `Codex phase skipped
(mode=…)` summary line.

## Control flow (who runs what, in what order)

1. **Outer session (the command file).** Run only the cheap, abort-guaranteeing preconditions — so a
   guaranteed abort never spawns a subagent:
   - **Selector resolution & STOP-and-ask disambiguation** — resolve `$ARGUMENTS` via
     `ptp-change-selector`. If it is ambiguous in a way that must STOP and ask the user, the outer
     session does that (the subagent is non-interactive and cannot ask).
   - **Resolve `codex.mode` per `ptp-codex-mode`** and apply its decision contract. Only
     `required` + `codex` missing **STOPs** here (with the install-or-change-mode message). Under
     `auto` + missing or `off`, Phase 2 will be skipped inside the subagent (not an outer STOP).
   - The outer session does **not** run a branch guard — this command is read-only (like the
     read-only reviewers and `/ptp:status`).
2. **`ptp-run-at-model` at `opus.high`.** Invoke the skill with target `opus.high`, passing the
   already-resolved `codex.mode` decision, and the work being "run the `ptp-review-brainstorm-full`
   skill over the already-resolved scope." It spawns one foreground `opus` subagent (high effort
   directive) that performs Phase 1 → gate → Phase 2 → combined verdict, **editing nothing**, and
   relays its terminal result per `ptp-run-at-model`'s *Result relay*. The subagent runs **no** branch
   guard and must **not** launch `ptp-branch-prep` (read-only command — none ran outer, none should
   run inner). Do **not** split the phases across subagents and do **not** add a nesting guard — every
   inner step is inline skill work or an external `codex exec` Bash subprocess, neither of which
   spawns an Agent or a Workflow.
3. **Relay.** The session surfaces the subagent's combined terminal state verbatim in meaning,
   including the mode-skip success state.

The per-change **brainstorm-file existence** check is part of Phase 1's rubric (via
`ptp-review-brainstorm`: a missing file is a Critical finding, not an abort), so it runs **inside**
the subagent, not as an outer abort precondition — exactly as the single-reviewer command does.

## Phase 1 — Superpowers brainstorm review (composed, not re-authored)

Phase 1 runs the existing `ptp-review-brainstorm` skill's methodology over the resolved scope:
**locate the brainstorm** (change-scoped `openspec/changes/<id>/brainstorm.md` preferred;
deterministic general `openspec/brainstorms/*-brainstorm.md` fallback; empty-arg = every active
change), **apply the rubric** (existence & non-placeholder; ≥2 real options with the four tradeoff
axes + spec-interaction; recommendation with rationale; assumptions; scope/blast-radius; spec
interaction; usable handoff), **classify** Critical/High/Medium/Low, and **assign PASS/WARN/FAIL**.
Report-only — Phase 1 never hand-edits the brainstorm. This skill **defers** all of that to
`ptp-review-brainstorm` rather than restating it, so the rubric lives in exactly one place.

## Phase-1-gates-Phase-2 gate

Phase 1 must produce a **usable verdict on a brainstorm that exists** — i.e. the brainstorm was
**located** and reviewed (PASS, WARN, or FAIL all count as usable). Phase 2 proceeds **only when a
brainstorm was located**, because Phase 2 (Codex) needs that brainstorm text to review:

- **Located brainstorm (PASS / WARN / FAIL).** Phase 2 proceeds — **a thin-brainstorm WARN/FAIL does
  NOT block the Codex second opinion**; the value of a dual review is getting *both* independent
  verdicts on the *same* brainstorm.
- **No brainstorm located (the Critical "no brainstorm to review" FAIL).** Phase 2 is **skipped** —
  there is no brainstorm text for Codex to review, so a second opinion is impossible. The run goes
  straight to the combined `REVIEW FINDINGS — REVISE BRAINSTORM` state recommending `/ptp:brainstorm
  <id>` *first* (the brainstorm must be authored before there is anything to second-opinion). This is
  reported distinctly from a `codex.mode` mode-skip: the cause is a missing brainstorm, not a mode
  decision.

This is a deliberate contrast with the inline-fix `-full` siblings, where Phase 1 must reach `DONE`
(zero confirmed findings) before Phase 2 starts; here there is no fix loop and thus no
`DONE`-to-converge, so the gate is only "was a brainstorm located and reviewed," which a located
brainstorm satisfies.

## Phase 2 — Codex brainstorm review (mode-gated, closed-book, no validate)

**Mode gate (per `ptp-codex-mode`).** Apply the decision contract to the mode resolved in the outer
preconditions. If the decision is to **skip** Codex (`off`, or `auto` with `codex` not on PATH), do
**not** start Phase 2 and add the non-silent `Codex phase skipped (mode=…)` line to the summary. The
combined terminal state is then `PHASE 1 DONE — CODEX SKIPPED (mode=…)` (green-class success) **only
when Superpowers PASSed**; a Superpowers WARN/FAIL with Codex mode-skipped is `REVIEW FINDINGS —
REVISE BRAINSTORM` (non-green) per the precedence in *Combined verdict and report shape* below.
(`required` + missing already STOPped in the outer preconditions.)

**Closed-book mechanics (from `codex-review-plan.md`, retargeted).** When the mode permits Codex, the
caller (the subagent) does all the reading and assembles one self-contained prompt:

1. Read the brainstorm (and existing specs/changes for context) — you, via Read.
2. Build ONE closed-book prompt containing, in order: the **brainstorm rubric** as the audit
   instructions (the same rubric `ptp-review-brainstorm` defines — ≥2 options with tradeoffs,
   recommendation with rationale, assumptions, scope, spec-interaction, usable handoff; classify
   Critical/High/Medium/Low; end with exactly one `VERDICT: PASS|WARN|FAIL`); the full text of the
   brainstorm under a clear delimiter; any cited context excerpts; and a hard instruction block:
   *"Do NOT run any commands. Review only the text provided above. There is no `openspec validate`
   step — a brainstorm precedes any proposal/spec, so there is nothing to validate."*
3. Pipe it to Codex over **stdin**: `printf '%s' "$PROMPT" | codex exec -s read-only -`. Keep
   `-s read-only`. Never pass `--full-auto`, `--sandbox workspace-write`, or
   `--dangerously-bypass-approvals-and-sandbox`. Sandbox noise is harmless — Codex needs no commands
   here.

**Deliberate difference — NO `openspec validate`.** `codex-review-plan.md` inlines an authoritative
`openspec validate --strict` result; the brainstorm review **omits it**, because a brainstorm
precedes any proposal/spec — there is nothing to validate. The skill **states this omission
explicitly** so a maintainer does not add a validate call that would error, exactly as
`ptp-review-brainstorm` does.

## Combined verdict and report shape

Fold the two per-reviewer verdicts (Superpowers PASS/WARN/FAIL; Codex PASS/WARN/FAIL or skipped) into
one combined terminal state:

Evaluate the rows **top to bottom and take the first match** — `REVIEW FINDINGS` has precedence over
the green mode-skip state, so a non-pass is **never** masked as green:

| Combined terminal state | When (first match wins) | Class |
|-------------------------|------|-------|
| `REVIEW FINDINGS — REVISE BRAINSTORM` | at least one reviewer returned WARN or FAIL (including a Superpowers WARN/FAIL when Codex was mode-skipped) | non-green |
| `BOTH REVIEWERS PASS` | Superpowers PASS **and** Codex PASS | green |
| `PHASE 1 DONE — CODEX SKIPPED (mode=…)` | Superpowers **PASS** and Codex skipped by mode | green |

The non-green `REVIEW FINDINGS` row is listed **first** deliberately: the green mode-skip state is
reached **only when Superpowers PASSed** and Codex was skipped — a Superpowers WARN/FAIL with Codex
skipped is a `REVIEW FINDINGS — REVISE BRAINSTORM` outcome (the `Codex phase skipped (mode=…)` line is
still reported, but the combined state is non-green). One non-pass label covers both WARN and FAIL
because the remedy is identical — regenerate via `/ptp:brainstorm` — and brainstorm review, being
advisory and report-only, draws no apply/archive gate off the WARN/FAIL distinction. The per-reviewer
PASS/WARN/FAIL detail is **always** reported under the combined state, so a reviewer disagreement (one
PASS, one WARN/FAIL) is visible.

Report shape:

- **Single change:** the Phase 1 (Superpowers) findings grouped by severity + verdict; the Phase 2
  (Codex) findings + verdict (or the `Codex phase skipped (mode=…)` line); the combined terminal
  state; the next step (`/ptp:plan <id>` on `BOTH REVIEWERS PASS` **and** on `PHASE 1 DONE — CODEX
  SKIPPED (mode=…)` — both are green success states where Superpowers PASSed, so the user proceeds to
  `/ptp:plan`; re-run `/ptp:brainstorm <id>` to revise, then re-run `/ptp:review-brainstorm-full
  <id>`, on `REVIEW FINDINGS — REVISE BRAINSTORM`).
- **All changes / multi-change (empty argument):** a summary table (`change-id → combined state` +
  per-reviewer verdicts) first, then a detail block for each non-`BOTH REVIEWERS PASS` change —
  mirroring `ptp-review-brainstorm`'s all-changes report.

Never hand-edit the brainstorm — mirrors `/ptp:review-brainstorm`'s and `/ptp:review-plan`'s "report,
don't silently fix" rule.

## Read-only contract

`/ptp:review-brainstorm-full` performs **no** git operations, runs **no** `ptp-branch-guard`, edits
no file (including the brainstorm), runs **no** `openspec validate`, runs **no** inline fix loop, and
triggers **no** other ptp command. It reads the brainstorm (and existing specs/changes for context),
optionally invokes Codex read-only over stdin, and reports. This is the same read-only posture as
`/ptp:review-brainstorm`, `/ptp:review-plan`, the other read-only reviewers, and `/ptp:status`, all
of which are exempt from the branch guard. Note this makes `/ptp:review-brainstorm-full` the **one
read-only `-full` orchestrator** — the existing two (`review-full`, `review-plan-full`) are
write-capable fix loops; the README Step 4 blurb is updated to keep that distinction accurate.

## Files

- **Create:** `skills/ptp-review-brainstorm-full/SKILL.md` — the dual-reviewer report-only
  brainstorm-review contract (Phase 1 composed from `ptp-review-brainstorm`, gate, Phase 2 Codex
  closed-book no-validate, combined verdict, read-only hard rules).
- **Create:** `commands/review-brainstorm-full.md` — thin front door: outer preconditions
  (selector disambiguation STOP; `codex.mode` resolution incl. `required`+missing STOP), then
  `ptp-run-at-model` at `opus.high` delegating to the skill.
- **Modify:** `README.md` — four edits: Step 1 entry; Step 4 family-blurb `-full`-orchestrator count
  (`two` → `three`) with the read-only nuance; Quick-reference-card line; `ptp-review-brainstorm-full`
  Skills-table row.
- **Modify:** `.claude-plugin/plugin.json` — `.version` `0.1.22 → 0.1.23`.
- **Modify:** `.claude-plugin/marketplace.json` — `.plugins[0].version` `0.1.22 → 0.1.23`.
- **Create:** `specs/review-brainstorm/spec.md` — ADDED requirements for the `-full` command + skill
  in the existing `review-brainstorm` capability.

## Test plan

These are documentation (markdown) and manifest (JSON) artifacts — there is no executable test suite.
Verification is by contract review plus a manifest-consistency check and an `openspec validate`:

- Confirm `commands/review-brainstorm-full.md` matches the house thin-command shape (frontmatter
  `description` + `argument-hint`; read-only wrapping prose with outer preconditions incl.
  `required`+missing-codex STOP; `ptp-run-at-model` at `opus.high`; `## Hard rules` read-only, no
  validate, no inline fixing, no other ptp command, Codex stdin/`-s read-only`).
- Confirm `skills/ptp-review-brainstorm-full/SKILL.md` composes Phase 1 from `ptp-review-brainstorm`,
  states the Phase-1-gates-Phase-2 gate, runs Phase 2 Codex closed-book with the explicit
  no-`openspec validate` note, emits the three combined terminal states, states the no-iteration-cap /
  no-inline-fix divergence explicitly, and is marked read-only.
- Confirm `README.md` documents `/ptp:review-brainstorm-full` (Step 1 area + Quick-reference card) and
  the `ptp-review-brainstorm-full` skill (Skills table), and that the Step 4 family blurb reads
  `three` `-full` orchestrators with the read-only nuance (no stale `two`-`-full` framing remains).
- Grep both manifests and confirm each reads `0.1.23` (no `0.1.22` remains).
- `npx -y openspec validate 0012_01_review-brainstorm-full --strict` passes.

## Rollback

Read-only, purely additive. Rollback = delete `commands/review-brainstorm-full.md` and
`skills/ptp-review-brainstorm-full/`, revert the four README edits, revert both manifests to
`0.1.22`, and drop the spec delta. No data or state migration.
