# Tasks — 0062_01_review-autorecut-config-key

## 1. Schema + writer

- [x] 1.1 Add the `review.autoRecutOnBudgetExceeded` row to README §Configuration (boolean, default
      `false`, next to the other `review.*` rows); verify:
      `grep -c "autoRecutOnBudgetExceeded" README.md` returns at least 1.
- [x] 1.2 Add a `boolean`-kind registry entry for `review.autoRecutOnBudgetExceeded` to
      `skills/ptp-config/SKILL.md`'s parameter registry (jsonPath `["review",
      "autoRecutOnBudgetExceeded"]`, default `false`), a step-4 `kind = boolean` subsection
      (`AskUserQuestion` offering `on (true)` / `off (false)`, written as a JSON boolean), a step-3
      malformed-`review`-parent row (shared with the two existing `review.*` keys), and step-6
      error-table + hard-rule rows for the new kind; verify:
      `grep -c "kind:.*boolean\|kind = .boolean." skills/ptp-config/SKILL.md` returns at least 1.

## 2. Reader resolution

- [x] 2.1 Add a `review.autoRecutOnBudgetExceeded` resolution subsection to `skills/ptp-full/SKILL.md`'s
      *Precondition* section: resolved once up front alongside `codex.mode`, forgiving-reader posture
      (missing file/key/wrong type/parse error → prior layer's value, default `false`), over the
      `ptp-workspace` layered-config contract; verify:
      `grep -c "autoRecutOnBudgetExceeded" skills/ptp-full/SKILL.md` returns at least 1.
- [x] 2.2 State plainly in that subsection that this is the single resolution site for both
      `/ptp:full` and `/ptp:full-plan` (per `ptp-full`'s front-matter ownership of that command), and
      that resolving it here makes no behavioral change on its own — `0062_02` is what reads it;
      verify: `grep -c "full-plan" skills/ptp-full/SKILL.md` returns at least 5 (the skill already
      names `full-plan` elsewhere; this task adds one more mention in the new subsection).

## 3. Spec delta

- [x] 3.1 Write an ADDED requirement to `specs/config/spec.md` for the new key's schema, default, and
      writer validity rule (only a JSON boolean is ever written); verify:
      `npx -y openspec validate 0062_01_review-autorecut-config-key --strict` passes.
- [x] 3.2 Write an ADDED requirement to `specs/full-plan/spec.md` for the resolution contract
      (forgiving reader, default `false`, single site covering `/ptp:full` and `/ptp:full-plan`);
      verify: `npx -y openspec validate 0062_01_review-autorecut-config-key --strict` passes.

## 4. Verification

- [x] 4.1 Run `node scripts/check-prompt-budgets.js` and confirm it reports only the two pre-existing
      violations (`ptp-brainstorming` description-form, `ptp-verification-before-completion`
      description-present); verify: exit code and violation count match the pre-change baseline.
