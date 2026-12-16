# Tasks — 0062_02_review-autorecut-auto-recut-gate

## 1. The auto-recut subsection

- [x] 1.1 Insert *Auto re-cut on budget exceeded* into `skills/ptp-full/SKILL.md` Phase A step 3,
      stating the trigger (exactly `ARTIFACT BUDGET EXCEEDED` / `PHASE 2 ARTIFACT BUDGET EXCEEDED`
      plus the resolved config true), the action (invoke `/ptp:plan-multiple <id>` re-cut mode, take
      its step-6 report verbatim, splice children at the parent's position per `ptp-change-selector`
      §4b, plan-review each child, re-apply the gate); verify:
      `grep -c "Auto re-cut on budget exceeded" skills/ptp-full/SKILL.md` returns at least 1.
- [x] 1.2 State the scope decision precisely: covers only the plan-review budget halt, never a
      slice's own `/ptp:plan` `NEEDS SPLIT`; an auto-recut child's own `NEEDS SPLIT` counts as hitting
      that lineage's cap immediately; verify:
      `grep -c "NEEDS SPLIT" skills/ptp-full/SKILL.md` returns at least 2 (the existing mention plus
      this task's new one).
- [x] 1.3 State the two recursion-safety caps (per-lineage depth cap = 2; total growth cap =
      `max(originalCount*3, originalCount+2)`) and the cap-hit fallback (STOP for that lineage,
      reporting the cap, recommending the manual command); verify:
      `grep -c "depth cap\|growth cap" skills/ptp-full/SKILL.md` returns at least 2.
- [x] 1.4 State that the auto-recut step runs identically on the serial and parallel gate paths (same
      trigger, splice rule, caps, and report content), and that `ptp-full-apply`'s apply-convergence
      gate reads no config and is unaffected; verify:
      `grep -c "identically on the serial and parallel" skills/ptp-full/SKILL.md` returns at least 1.

## 2. Terminal report + hard rules

- [x] 2.1 Add an *Auto re-cut slices* subsection to the Terminal report section, populated on both the
      STOP-report and ran-to-completion paths whenever any auto re-cut ran, relaying each triggering
      `plan-multiple` re-cut's step-6 report verbatim (parent id, children ids/scopes, moved artifact
      locations); verify: `grep -c "Auto re-cut slices" skills/ptp-full/SKILL.md` returns at least 1.
- [x] 2.2 Add one Hard rules line summarizing the trigger/scope/cap contract; verify:
      `grep -c "autoRecutOnBudgetExceeded" skills/ptp-full/SKILL.md` returns at least 3 (the 0062_01
      precondition mention, the new subsection, and this hard-rule line).

## 3. Spec delta

- [x] 3.1 Write an ADDED requirement to `specs/full-plan/spec.md` for the trigger, action, scope
      decision, and both-paths-identical rule; verify:
      `npx -y openspec validate 0062_02_review-autorecut-auto-recut-gate --strict` passes.
- [x] 3.2 Write an ADDED requirement to `specs/full-apply-review-target/spec.md` stating the
      apply-convergence gate is unaffected by this setting; verify:
      `npx -y openspec validate 0062_02_review-autorecut-auto-recut-gate --strict` passes.

## 4. Verification

- [x] 4.1 Run `node scripts/check-prompt-budgets.js` and confirm it reports only the two pre-existing
      violations; verify: exit code and violation count match the pre-change baseline.
- [x] 4.2 Run `node scripts/ptp-skill-behavior-tests.js` and confirm it still reports `OK`; verify: no
      new FAIL lines appear.
