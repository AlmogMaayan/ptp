# Tasks — 0029_01_rename-full-run-to-full-apply

> Text-only rename + version bump, covering **every apply-phase "run" repo-wide** (the widened scope
> — see `brainstorm.md` § *Scope widening*): the `full-run` identifier family (§§1–5) **and** all
> apply-phase prose (§6). Substitute ONLY the specific tokens / enumerated phrases in `design.md`;
> never a bare word-boundary "run". Do NOT touch `run-at-model` / `ptp-run-at-model`,
> `ptp-branch-prep`, `skills/ptp-archive-force/SKILL.md`'s "Dry-run phase", the execution-instance
> "the whole run" / "launch the run workflow" phrasing inside `ptp-full-apply`, any other generic
> "run" verb, or `openspec/changes/archive/`. Do NOT edit `openspec/specs/*/spec.md` directly — the
> canonical specs are updated at archive time from this change's deltas.

## 1. Rename the workflow script
- [x] 1.1 `git mv workflows/ptp-full-run.js workflows/ptp-full-apply.js`.
- [x] 1.2 In `workflows/ptp-full-apply.js`, change `meta.name: 'ptp-full-run'` → `'ptp-full-apply'`.
      Leave the `effortDirective`, `APPLY_SCHEMA`, `REVIEW_SCHEMA`, and all machine enums
      (`stageReached`, `terminalState`) unchanged. (The `.gitattributes` `workflows/*.js` LF rule
      already covers the new filename by glob — no `.gitattributes` edit.)

## 2. Rename the command
- [x] 2.1 `git mv commands/full-run.md commands/full-apply.md`.
- [x] 2.2 In `commands/full-apply.md`, replace `/ptp:full-run` → `/ptp:full-apply`, the
      `ptp-full-run` skill reference → `ptp-full-apply`, `workflows/ptp-full-run.js` →
      `workflows/ptp-full-apply.js`, and `Workflow({ name: 'ptp:ptp-full-run' … })` →
      `'ptp:ptp-full-apply'`. Update the `meta.name is ptp-full-run` prose → `ptp-full-apply`.

## 3. Rename the skill
- [x] 3.1 `git mv skills/ptp-full-run skills/ptp-full-apply`.
- [x] 3.2 In `skills/ptp-full-apply/SKILL.md`: update `name: ptp-full-run` frontmatter →
      `ptp-full-apply`; the `# ptp-full-run — …` heading → `# ptp-full-apply — …`; the `description:`
      line's `/ptp:full-run` and `ptp-full-run` → `/ptp:full-apply` / `ptp-full-apply`; both
      `Workflow({ name: 'ptp:ptp-full-run' … })` call sites (main launch + `resumeFromRunId` resume
      path) → `'ptp:ptp-full-apply'`; `workflows/ptp-full-run.js` refs → `workflows/ptp-full-apply.js`;
      every `/ptp:full-run` and `ptp-full-run` prose reference → `/ptp:full-apply` / `ptp-full-apply`.

## 4. Update workflow-name call sites in the other launchers
- [x] 4.1 `commands/full.md`: `Workflow({ name: 'ptp:ptp-full-run' … })` → `'ptp:ptp-full-apply'`;
      `ptp-full-run` flow/skill refs → `ptp-full-apply`; `/ptp:full-run` → `/ptp:full-apply`.
- [x] 4.2 `skills/ptp-full/SKILL.md`: `Workflow({ name: 'ptp:ptp-full-run' … })` →
      `'ptp:ptp-full-apply'`; `ptp-full-run` flow/skill refs → `ptp-full-apply`; `/ptp:full-run` →
      `/ptp:full-apply`.

## 5. Update remaining identifier cross-references
- [x] 5.1 `README.md`: all `/ptp:full-run` → `/ptp:full-apply`; `ptp-full-run` (skill/workflow) →
      `ptp-full-apply`.
- [x] 5.2 `agents/ptp-apply.md` and `agents/ptp-review.md`: `ptp-full-run` → `ptp-full-apply`;
      `/ptp:full-run` → `/ptp:full-apply`.
- [x] 5.3 `commands/apply.md`: `ptp-full-run` → `ptp-full-apply`.
- [x] 5.4 `commands/full-plan.md`: `/ptp:full-run` → `/ptp:full-apply`.
- [x] 5.5 `skills/ptp/SKILL.md`: `/ptp:full-run` → `/ptp:full-apply`; `full-run` flow ref →
      `full-apply`.
- [x] 5.6 `skills/ptp-branch-guard/SKILL.md`: `full-run` (in the command list) → `full-apply`;
      `/ptp:full-run` → `/ptp:full-apply`.
- [x] 5.7 `skills/ptp-change-selector/SKILL.md`: `ptp-full-run` → `ptp-full-apply`; `full-run`
      (command list) → `full-apply`; `full-run flow` prose → `full-apply flow`.
- [x] 5.8 `skills/ptp-codex-mode/SKILL.md`: `/ptp:full-run` → `/ptp:full-apply`; `ptp-full-run`
      (skill/workflow) → `ptp-full-apply`; `workflows/ptp-full-run.js` → `workflows/ptp-full-apply.js`.
- [x] 5.9 `skills/ptp-run-at-model/SKILL.md`: `workflows/ptp-full-run.js` →
      `workflows/ptp-full-apply.js`; `ptp-full-run` cross-refs → `ptp-full-apply`; `full-run` (in the
      `full`/`full-plan`/`full-run` family list) → `full-apply`. Do NOT rename `ptp-run-at-model` /
      `run-at-model` itself.
- [x] 5.10 `skills/ptp-workflow-cache-heal/SKILL.md`: the `Workflow({ name: 'ptp:ptp-full-run' })`
      mentions → `'ptp:ptp-full-apply'`; `skills/ptp-full-run/SKILL.md` path → `skills/ptp-full-apply/SKILL.md`;
      `commands/full-run.md` path → `commands/full-apply.md`.

## 6. Update apply-phase prose repo-wide (every "run" that names this phase)
> First-class scope target under the widened scope. Rename the enumerated apply-phase phrases only;
> leave generic "runs …" verbs and the excluded phrases (see the intro note) untouched.
- [x] 6.1 `README.md`: "into the run phase" → "into the apply phase"; "the run phase" → "the apply
      phase" everywhere it names this phase (keep generic "runs …" verbs untouched).
- [x] 6.2 `commands/full.md`: frontmatter `description` "Plan-and-run" → "Plan-and-apply"; the
      "Run phase (the `ptp-full-apply` flow)" heading → "Apply phase (…)"; every body "the run phase"
      → "the apply phase"; "the run-convergence gate" → "the apply-convergence gate".
- [x] 6.3 `skills/ptp-full/SKILL.md`: frontmatter `description` and the `# ptp-full — plan-then-run …`
      heading "plan-then-run" → "plan-then-apply"; the "## Phase B — run …" heading → "## Phase B —
      apply …"; every "the run phase" → "the apply phase"; "Run-convergence gate" →
      "Apply-convergence gate". (Do NOT change "launch the run workflow" / "halts the whole run" —
      those are the excluded execution-instance sense.)
- [x] 6.4 `skills/ptp-archive-and-deploy/SKILL.md`: "plan and run phases" → "plan and apply phases";
      "blocking the run phase" → "blocking the apply phase".
- [x] 6.5 `skills/ptp-change-selector/SKILL.md`: "full-run flow (apply + review-full per slice)" →
      "full-apply flow (apply + review-full per slice)" — this is an **identifier** ref already handled
      by 5.7; listed here only so the apply-phase enumeration is exhaustive. No separate edit if 5.7 done.
- [x] 6.6 Confirm the excluded phrases were NOT altered: `skills/ptp-archive-force/SKILL.md`'s
      "Dry-run phase (no writes)" and, inside `ptp-full-apply` / `commands/full-apply.md`, "the whole
      run" / "start of the run" / "run journal" / "launch the run workflow" remain verbatim.

## 7. Version bump
- [x] 7.1 `.claude-plugin/plugin.json`: `"version": "0.1.38"` → `"0.2.0"`.
- [x] 7.2 `.claude-plugin/marketplace.json`: `plugins[0].version` `"0.1.38"` → `"0.2.0"`.

## 8. Verification (maps to proposal Success criteria)
- [x] 8.1 Run `git grep -nE '(/ptp:)?(ptp[:-])?full-run' -- ':!openspec/changes/archive' ':!openspec/changes/0029_01_rename-full-run-to-full-apply'` —
      expect **zero** matches across the active tree. (The two excluded paths legitimately keep the
      old token: `archive/` is immutable history and this change's own folder names the old token as
      the rename's subject — excluding it keeps the check robust whether or not the planning
      artifacts have been committed.)
- [x] 8.2 Run `git grep -nE "ptp:ptp-full-run|ptp-full-run\.js" -- ':!openspec/changes/archive' ':!openspec/changes/0029_01_rename-full-run-to-full-apply'` —
      expect **zero** matches.
- [x] 8.3 Confirm `commands/full-apply.md`, `skills/ptp-full-apply/SKILL.md`,
      `workflows/ptp-full-apply.js` exist and the old paths are gone
      (`git status` shows the renames).
- [x] 8.4 Confirm `workflows/ptp-full-apply.js` has `meta.name: 'ptp-full-apply'`.
- [x] 8.5 Confirm both `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` report
      `"version": "0.2.0"`.
- [x] 8.6 Confirm `run-at-model` / `ptp-run-at-model` and `ptp-branch-prep` names are unchanged, and
      no generic "run" verb was altered.
- [x] 8.7 Run `git grep -niE '(^| )run phase|plan-and-run|plan-then-run|Phase B — run|run-convergence gate' -- ':!openspec/changes/archive' ':!openspec/changes/0029_01_rename-full-run-to-full-apply' ':!openspec/specs'` —
      expect **zero** matches (all apply-phase prose renamed). The `(^| )` space anchor deliberately
      excludes `ptp-archive-force`'s "Dry**-**run phase" (hyphen-preceded, not the apply phase);
      `openspec/specs` is excluded because its canonical prose is updated at archive time from the
      deltas, not by direct edit.
- [x] 8.8 Run `npx -y openspec validate 0029_01_rename-full-run-to-full-apply --strict` — expect pass.
