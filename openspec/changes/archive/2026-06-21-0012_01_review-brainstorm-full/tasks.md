# Tasks — 0012_01_review-brainstorm-full

> For Claude: implement sequentially. These are markdown/JSON artifacts (no executable test
> suite); "verification" means contract review of the markdown plus a manifest-consistency grep and
> `openspec validate --strict`. The command/skill files are authored in `/ptp:apply`, not here.

## 1. Shared skill — `skills/ptp-review-brainstorm-full/SKILL.md`

- [x] 1.1 Create `skills/ptp-review-brainstorm-full/SKILL.md` with frontmatter (`name:
      ptp-review-brainstorm-full`, a `description` in the house style: use this skill when running
      the dual-reviewer report-only brainstorm review behind `/ptp:review-brainstorm-full`).
- [x] 1.2 Add a **Purpose** section: this skill owns the dual-reviewer (Superpowers + Codex)
      **report-only** brainstorm-review contract and is the single source of truth the thin
      `/ptp:review-brainstorm-full` command delegates to (the `commands/config.md` →
      `skills/ptp-config` split). It is the dual-reviewer variant of `/ptp:review-brainstorm`, exactly
      as `/ptp:review-plan-full` is to `/ptp:review-plan`. Reviews a change's `brainstorm.md`.
- [x] 1.3 Add a **Resolved tension: report-only, NOT a fix loop** section, stated explicitly: unlike
      `/ptp:review-full` and `/ptp:review-plan-full`, this skill runs each reviewer **once** and
      emits a combined verdict — it does NOT loop, does NOT count findings to zero, does NOT invoke
      `ptp-review-loop`, does NOT add a `brainstorm` kind to it, and **never hand-edits the
      brainstorm**. Therefore there is **no iteration cap** (no `review.maxIterations`, no
      `ITERATION CAP REACHED` / `PHASE 2 ITERATION CAP REACHED` state). State this so a maintainer
      does not "restore" loop/fix machinery that would contradict the shipped `/ptp:review-brainstorm`
      report-only contract.
- [x] 1.4 Document **Phase 1 — Superpowers brainstorm review (composed, not re-authored)**: defer the
      locate-the-brainstorm rule, the rubric, the Critical/High/Medium/Low classification, and the
      PASS/WARN/FAIL verdict to the existing `ptp-review-brainstorm` skill (compose, do not restate
      the rubric). Report-only.
- [x] 1.5 Document the **Phase-1-gates-Phase-2 gate**: Phase 2 proceeds **only when a brainstorm was
      located** (PASS/WARN/FAIL all count) — a thin-brainstorm WARN/FAIL does **not** block the Codex
      second opinion (the value is getting both independent verdicts on the *same* brainstorm). A
      **missing** brainstorm (the Critical "no brainstorm to review" FAIL) **skips Phase 2** — there
      is no brainstorm text for Codex to review — and goes straight to the combined `REVIEW FINDINGS —
      REVISE BRAINSTORM` state recommending `/ptp:brainstorm <id>` first, reported distinctly from a
      `codex.mode` mode-skip. Contrast with the inline-fix `-full` siblings, where Phase 1 must reach
      `DONE` first.
- [x] 1.6 Document **Phase 2 — Codex brainstorm review (mode-gated, closed-book, no validate)**:
      apply the `ptp-codex-mode` decision contract (skip per `off` or `auto`+missing → the non-silent
      `Codex phase skipped (mode=…)` line, with the combined state `PHASE 1 DONE — CODEX SKIPPED
      (mode=…)` only when Superpowers PASSed — a Superpowers WARN/FAIL with Codex mode-skipped is
      `REVIEW FINDINGS — REVISE BRAINSTORM` per the precedence in 1.7; `required`+missing already
      STOPped in the command's outer preconditions). When permitted, run
      closed-book per `codex-review-plan.md` mechanics retargeted to the brainstorm: caller reads the
      brainstorm (+ context), inlines it and the brainstorm rubric as audit instructions into ONE
      stdin prompt, pipes to `codex exec -s read-only -`; Codex runs no commands and emits
      `VERDICT: PASS|WARN|FAIL`. **No `openspec validate`** — state the omission explicitly (a
      brainstorm precedes any spec). Never `--full-auto` / writable / bypassed sandbox.
- [x] 1.7 Document the **combined verdict + report**: fold the two per-reviewer verdicts into one
      combined terminal state, evaluated **`REVIEW FINDINGS — REVISE BRAINSTORM` first** (any reviewer
      WARN/FAIL — including a Superpowers WARN/FAIL when Codex was mode-skipped), then `BOTH REVIEWERS
      PASS` (both PASS), then `PHASE 1 DONE — CODEX SKIPPED (mode=…)` (Superpowers **PASS** + Codex
      mode-skipped) — so a Superpowers non-pass is **never** masked as the green mode-skip state.
      Always report the per-reviewer PASS/WARN/FAIL detail under the combined state (so a reviewer
      disagreement is visible). Single-change report = per-reviewer findings + combined verdict + next
      step (`/ptp:plan <id>` on **either** green state — `BOTH REVIEWERS PASS` or `PHASE 1 DONE — CODEX
      SKIPPED (mode=…)`; re-run `/ptp:brainstorm <id>` to revise then re-run
      `/ptp:review-brainstorm-full <id>` on `REVIEW FINDINGS`). Multi-change/empty-arg = summary table
      then per-non-PASS detail (mirror `ptp-review-brainstorm`). Never hand-edit the brainstorm.
- [x] 1.8 Add a **Hard rules** section: read-only — edits nothing (incl. the brainstorm), runs no
      git, runs no `ptp-branch-guard`, runs no `openspec validate`, runs no inline fix loop, and
      triggers no other ptp command; recommend the next command in text only; Codex only via
      `codex exec -s read-only` over stdin, Codex runs no commands.

## 2. Command — `commands/review-brainstorm-full.md`

- [x] 2.1 Create `commands/review-brainstorm-full.md` with frontmatter: `description` (dual-reviewer
      report-only brainstorm review — Superpowers then Codex per `codex.mode`; no inline fixing, no
      `openspec validate`) and an `argument-hint` for a change selector, matching the
      `commands/review-plan-full.md` / `commands/review-brainstorm.md` frontmatter style.
- [x] 2.2 Add a short body modeled on `commands/review-plan-full.md` + `commands/review-brainstorm.md`:
      state the **read-only / no-branch-guard** posture; run the **outer abort-preconditions** —
      selector disambiguation that must STOP and ask (preserve the empty-argument review-all-active
      default if the sibling supports it), and **resolve `codex.mode` per `ptp-codex-mode`** applying
      its decision contract with **only `required`+missing-codex STOPping** here; then invoke
      `ptp-run-at-model` with target `opus.high`, passing the resolved `codex.mode` decision, the work
      being "run the `ptp-review-brainstorm-full` skill over the resolved scope," noting the subagent
      runs no branch guard and must not launch `ptp-branch-prep`. Keep the command thin — the
      phases/rubric/verdict/report live in the skill.
- [x] 2.3 Add a brief note distinguishing `/ptp:review-brainstorm-full` from its siblings: it audits
      the brainstorm (like `/ptp:review-brainstorm`) with **no `openspec validate`**, but with **two
      reviewers**; and unlike `/ptp:review-full` / `/ptp:review-plan-full` it is **report-only** (no
      inline fix loop, no iteration cap).
- [x] 2.4 Add a `## Hard rules` section: read-only — no file edits, no git, no `ptp-branch-guard`, no
      `openspec validate`, no inline fix loop, no other ptp command triggered; report per-reviewer
      findings + combined verdict and recommend the next step only; run Codex only under
      `codex exec -s read-only` with the prompt over stdin (never `--full-auto` / writable / bypassed
      sandbox); Codex runs no commands.

## 3. README (four places)

- [x] 3.1 Add a `/ptp:review-brainstorm-full` entry to `README.md` near **Step 1 — Brainstorm**
      (next to the `/ptp:review-brainstorm` entry), describing the dual-reviewer (Superpowers + Codex
      per `codex.mode`) **report-only** brainstorm audit that reports per-reviewer PASS/WARN/FAIL and
      a combined verdict, runs no `openspec validate`, never edits the brainstorm, and is advisory.
- [x] 3.2 Update the **Step 4 — Review** family blurb: it currently reads "the six read-only
      reviewers, the four `-loop` commands, **the two `-full` orchestrators**." `/ptp:review-brainstorm-full`
      is a **third** `-full` orchestrator and is itself **read-only** (it never fixes), unlike the
      existing two which write. Edit the sentence so the `-full`-orchestrator count reads **three** and
      the read-only framing stays accurate (the existing two `-full` orchestrators are write-capable
      code/artifact loops; the new brainstorm `-full` is read-only) — leaving no stale `two`-`-full`
      framing. Pin the exact wording against the live sentence.
- [x] 3.3 Add a `/ptp:review-brainstorm-full <sel>` line to the README **Quick-reference card** (near
      the `/ptp:review-brainstorm` line).
- [x] 3.4 Add a `ptp-review-brainstorm-full` row to the README **Skills** table describing its role
      (the dual-reviewer report-only brainstorm-review contract the thin command delegates to;
      composes the `ptp-review-brainstorm` rubric + a Codex closed-book pass; no inline fixing, no
      validate).

## 4. Version bump (BOTH manifests, in lockstep)

- [x] 4.1 Bump `.claude-plugin/plugin.json` `.version` `0.1.22 → 0.1.23`.
- [x] 4.2 Bump `.claude-plugin/marketplace.json` `.plugins[0].version` `0.1.22 → 0.1.23`.

## 5. Spec delta — `specs/review-brainstorm/spec.md`

- [x] 5.1 Create `specs/review-brainstorm/spec.md` with **ADDED Requirements** extending the existing
      `review-brainstorm` capability (additive only; do not MODIFY the shipped report-only command/skill
      requirements). Add a requirement for the **`/ptp:review-brainstorm-full` command** (read-only,
      dual-reviewer, mode-gated Codex per `ptp-codex-mode` with the `required`+missing STOP, delegates
      to the skill via `ptp-run-at-model` at `opus.high`, no branch guard, no `openspec validate`, no
      inline fixing, triggers no other ptp command) with ≥1 scenario per behavior (delegation +
      opus.high; required+missing STOP; auto/off Codex skip + terminal state; read-only/no-validate/
      no-fix; triggers no other command).
- [x] 5.2 Add a requirement for the **`ptp-review-brainstorm-full` skill** (composes Phase 1 from
      `ptp-review-brainstorm`, gates Phase 2 on a **located** brainstorm — a missing brainstorm skips
      Phase 2 and yields `REVIEW FINDINGS — REVISE BRAINSTORM` — runs Phase 2 Codex closed-book
      read-only with no `openspec validate`, emits the combined verdict with `REVIEW FINDINGS — REVISE
      BRAINSTORM` taking **precedence** over the green mode-skip state (a Superpowers WARN/FAIL is
      never masked green): `REVIEW FINDINGS — REVISE BRAINSTORM` / `BOTH REVIEWERS PASS` /
      `PHASE 1 DONE — CODEX SKIPPED (mode=…)`, runs no inline fix loop / no iteration cap, never
      hand-edits the brainstorm) with ≥1 scenario per behavior — including a missing-brainstorm
      Phase-2-skip scenario and a Superpowers-non-pass-with-Codex-skipped non-green scenario. Use exact
      OpenSpec delta format (`## ADDED Requirements` → `### Requirement: …` with SHALL → `####
      Scenario:` each).

## 6. Verification (maps to proposal Success criteria)

- [x] 6.1 Confirm `commands/review-brainstorm-full.md` matches the house thin-command shape
      (frontmatter `description` + `argument-hint`; read-only wrapping prose with the outer
      preconditions incl. `required`+missing-codex STOP and `ptp-run-at-model` at `opus.high`; `##
      Hard rules` read-only, no validate, no inline fix, no other ptp command, Codex stdin/`-s
      read-only`).
- [x] 6.2 Confirm `skills/ptp-review-brainstorm-full/SKILL.md` composes Phase 1 from
      `ptp-review-brainstorm`, states the Phase-1-gates-Phase-2 gate, runs Phase 2 Codex closed-book
      with the explicit no-`openspec validate` note, emits the three combined terminal states, states
      the no-iteration-cap / no-inline-fix divergence explicitly, and is marked read-only.
- [x] 6.3 Confirm `README.md` documents `/ptp:review-brainstorm-full` (Step 1 area + Quick-reference
      card) and the `ptp-review-brainstorm-full` skill (Skills table), and that the Step 4 family
      blurb reads `three` `-full` orchestrators with the read-only nuance (no stale `two`-`-full`
      framing remains).
- [x] 6.4 Confirm both manifests read `0.1.23` (grep `0.1.23` in both `.claude-plugin/plugin.json`
      and `.claude-plugin/marketplace.json`; confirm no `0.1.22` remains in either).
- [x] 6.5 Run `npx -y openspec validate 0012_01_review-brainstorm-full --strict` and confirm it
      passes.
