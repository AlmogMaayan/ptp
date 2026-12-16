# Tasks — 0011_01_review-brainstorm-command

> For Claude: implement sequentially. These are markdown/JSON artifacts (no executable test
> suite); "verification" means contract review of the markdown plus a manifest-consistency grep.
> The command/skill files are authored in `/ptp:apply`, not here — this change's apply step
> creates them.

## 1. Shared skill — `skills/ptp-review-brainstorm/SKILL.md`

- [x] 1.1 Create `skills/ptp-review-brainstorm/SKILL.md` with frontmatter (`name:
      ptp-review-brainstorm`, a `description` matching the house style of
      `skills/ptp-config/SKILL.md` — when to use it: reviewing a change's `brainstorm.md` quality
      before `/ptp:plan`).
- [x] 1.2 Add a **Purpose** section: this skill owns the brainstorm-review methodology and is the
      single source of truth the thin `/ptp:review-brainstorm` command delegates to; it is the
      read-only quality gate one step earlier than `/ptp:review-plan`, between `/ptp:brainstorm`
      and `/ptp:plan`.
- [x] 1.3 Document **locating the brainstorm**: prefer
      `openspec/changes/<change-id>/brainstorm.md` (the `/ptp:brainstorm` output); if absent, fall
      back to a general `openspec/brainstorms/*-brainstorm.md` (the `/ptp:brainstorm-only` output)
      only when one is unambiguously associated — mirroring `/ptp:plan`'s Preconditions ordering.
      Define **unambiguously associated** deterministically: a general file is associated iff it
      names the change id (or its `NN_` story / `epic:` token) in its filename or body, and
      **exactly one** general file matches; zero or two-or-more matches → no fallback (the missing
      change-scoped brainstorm is the Critical finding), so the apply step needs no invented heuristic.
      State the empty-argument default (review every active change's `brainstorm.md`) and that a
      general brainstorm with no change folder is out of scope entirely — the command is selector-only
      (`ptp-change-selector` resolves change selectors, not file paths), so a general file enters
      review only via the deterministic association fallback for a resolved change, never as a
      standalone file-path argument.
- [x] 1.4 Document the **rubric** (retargeted from review-plan, NOT copied): (1) existence &
      non-placeholder; (2) ≥2 real options each with the four tradeoff axes (what it changes /
      risk-blast-radius / effort / reversibility) plus interaction-with-existing-specs, single
      option OK only with an explicit reasoned "only one viable"; (3) clear recommendation with
      rationale; (4) assumptions documented; (5) scope/blast-radius addressed; (6) interaction with
      existing specs considered; (7) usable handoff to `/ptp:plan`.
- [x] 1.5 Document the **classification** (vocabulary shared with `/ptp:review-plan`, retargeted):
      Critical = brainstorm missing entirely; High = placeholder/empty, no real second option
      without an "only one viable" rationale, no recommendation, or unusable handoff; Medium =
      shallow tradeoffs / recommendation without rationale / undocumented assumptions /
      scope unaddressed / spec-interaction not considered / usable-but-gappy handoff; Low = nits.
- [x] 1.6 Document the **verdict**: PASS (no Critical/High), WARN (High, no Critical), FAIL (any
      Critical) — same vocabulary as `/ptp:review-plan`.
- [x] 1.7 Document the **deliberate no-`openspec validate` difference** explicitly: a brainstorm
      precedes any proposal/spec, so there is nothing to validate; state this so a maintainer does
      not add a validate call that would error.
- [x] 1.8 Document the **report + next step**: single-change → findings grouped by severity →
      verdict → next step (PASS → `/ptp:plan <change-id>`; WARN/FAIL → re-run `/ptp:brainstorm` to
      revise, never hand-edit the brainstorm); all-changes → summary table (`change-id →
      PASS/WARN/FAIL` + counts) then a detail block per non-PASS change.
- [x] 1.9 Add a **Hard rules** section: read-only — edits nothing, fixes nothing, runs no git, runs
      no `ptp-branch-guard`, runs no `openspec validate`, and triggers no other ptp command;
      recommend the next command in text only.

## 2. Command — `commands/review-brainstorm.md`

- [x] 2.1 Create `commands/review-brainstorm.md` with frontmatter: `description` (read-only
      brainstorm-quality gate between `/ptp:brainstorm` and `/ptp:plan`) and an `argument-hint`
      for an optional change selector (omit to review all active changes), matching
      `commands/review-plan.md`'s frontmatter style.
- [x] 2.2 Add a short body, modeled on `commands/review-plan.md`'s wrapping prose: state the
      read-only / no-branch-guard posture; run the outer abort-preconditions (selector
      disambiguation that must STOP and ask; preserve the empty-argument review-all-active default);
      then invoke `ptp-run-at-model` with target `opus.high` and the work being "run the
      `ptp-review-brainstorm` skill over the resolved scope," noting the subagent runs no branch
      guard and must not launch `ptp-branch-prep`. Keep the command thin — the rubric/verdict/report
      live in the skill (the `commands/config.md` → `skills/ptp-config` split).
- [x] 2.3 Add a brief table or note distinguishing `/ptp:review-brainstorm` (audits the brainstorm
      before any artifacts exist; no validate) from `/ptp:review-plan` (audits the artifacts after
      `/ptp:plan`).
- [x] 2.4 Add a `## Hard rules` section: read-only — no file edits, no git, no `ptp-branch-guard`,
      no `openspec validate`, no other ptp command triggered; report findings + verdict and
      recommend the next step only.

## 3. README

- [x] 3.1 Add a `/ptp:review-brainstorm` entry to `README.md` near **Step 1 — Brainstorm** in the
      step-by-step workflow (the optional gate after brainstorm, before plan), describing the
      read-only brainstorm-quality audit that reports PASS/WARN/FAIL and is advisory.
- [x] 3.2 Add a `/ptp:review-brainstorm` line to the README **Quick-reference card** (near the
      brainstorm / plan entries).
- [x] 3.3 Add a `ptp-review-brainstorm` row to the README **Skills** table describing its role
      (the brainstorm-review rubric/protocol the thin command delegates to).
- [x] 3.4 Update the **Step 4 — Review** review-family blurb so its "read-only reviewers" count
      includes `/ptp:review-brainstorm` (it is a sixth read-only, no-branch-guard reviewer that runs
      at `opus.high` via `ptp-run-at-model`, exactly matching that blurb's description): change "the
      five read-only reviewers" to "the six read-only reviewers" in **both** places it appears in
      that sentence, so no stale `five` count remains.

## 4. Version bump (BOTH manifests, in lockstep)

- [x] 4.1 Bump `.claude-plugin/plugin.json` `.version` `0.1.21 → 0.1.22`.
- [x] 4.2 Bump `.claude-plugin/marketplace.json` `.plugins[0].version` `0.1.21 → 0.1.22`.

## 5. Verification (maps to proposal Success criteria)

- [x] 5.1 Confirm `commands/review-brainstorm.md` matches the house thin-command shape (frontmatter
      `description` + `argument-hint`; read-only wrapping prose invoking `ptp-run-at-model` at
      `opus.high`; `## Hard rules` read-only) and triggers no other ptp command.
- [x] 5.2 Confirm `skills/ptp-review-brainstorm/SKILL.md` states the locate-the-brainstorm ordering,
      the full rubric, the Critical/High/Medium/Low classification, the PASS/WARN/FAIL verdict, the
      report shape, and the explicit no-`openspec validate` difference, and is marked read-only.
- [x] 5.3 Confirm `README.md` documents `/ptp:review-brainstorm` (Step 1 area + Quick-reference
      card) and the `ptp-review-brainstorm` skill (Skills table), and that the Step 4 review-family
      blurb's read-only-reviewer count was updated to include it (no stale "five read-only reviewers"
      remains).
- [x] 5.4 Confirm both manifests read `0.1.22` (grep `0.1.22` in both `.claude-plugin/plugin.json`
      and `.claude-plugin/marketplace.json`; confirm no `0.1.21` remains in either).
- [x] 5.5 Run `npx -y openspec validate 0011_01_review-brainstorm-command --strict` and confirm it
      passes.
