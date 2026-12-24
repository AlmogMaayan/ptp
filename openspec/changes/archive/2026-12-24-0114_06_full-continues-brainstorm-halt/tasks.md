`FULL` is `skills/ptp-full/SKILL.md`.

## 1. Test first

- [x] 1.1 In `scripts/ptp-apply-role-tests.js`, beside the `0108_01` cases, add four cases on `FULL`: an unprefixed `forbids` for `Every other outcome is non-green`, and three `requires`, prefixed with `\*\*Phase 0 section\*\*(?:(?!\n- \*\*)[\s\S])*` to match only that bullet, for `` `continued` ``, `Open findings: unknown` and `Second reviewer never ran`; verify: `node scripts/ptp-apply-role-tests.js` fails on exactly these four cases.

## 2. Gate and handoff

- [x] 2.1 In `FULL`, rewrite the *Brainstorm-convergence gate* paragraph of Phase 0 as the allowed-outcome list of `design.md`, and say that it reads no config key; verify: the `forbids` case of 1.1 passes. [prose-exempt: ptp-full outer session]
- [x] 2.2 In `FULL`, make the gate's *Purpose* bullet and its *Hard rules* bullet agree with 2.1, naming both size halts; verify: `grep -cE "Phase 0 converged \(or was skipped\)|Phase 0 ended green" skills/ptp-full/SKILL.md` prints 0. [prose-exempt: ptp-full outer session]
- [x] 2.3 In `FULL` Phase A step 1, pass "the brainstorm's open findings" as the open review findings input, omitted when the list is empty or missing; if `commands/plan-multiple.md` has no such input yet, stop as blocked; verify: `grep -c "the brainstorm's open findings" skills/ptp-full/SKILL.md` prints at least 1. [prose-exempt: ptp-full outer session]
- [x] 2.4 In the `0114_04` re-cut paragraph of `FULL`, name "the brainstorm's open findings", tagged "Phase 0's change id", as findings a first-decomposition slice starts with; if that paragraph is missing, stop as blocked; verify: the grep of 2.3 prints at least 2, and one for "Phase 0's change id" at least 1. [prose-exempt: ptp-full outer session]

## 3. Report

- [x] 3.1 In the *Phase 0 section* bullet of `FULL`'s *Terminal report*, add the status `continued` with the `design.md` table lines and no next-step recommendation, and its second-reviewer line on `ARTIFACT BUDGET EXCEEDED` only; verify: the three `requires` cases of 1.1 pass. [prose-exempt: ptp-full outer session]
- [x] 3.2 In the *Brainstorm-convergence STOP* bullet of `FULL`, replace "Phase 0 non-green" with the outcomes that still stop; verify: `grep -c "Phase 0 non-green" skills/ptp-full/SKILL.md` prints 0. [prose-exempt: ptp-full outer session]

## 4. Docs and release

- [x] 4.1 In the `/ptp:full` command row of `README.md`, replace "must converge to continue": a size halt continues into planning with the open findings, any other unconverged result stops; verify: `grep -c "must converge to continue" README.md` prints 0. [prose-exempt: README readers]
- [x] 4.2 Bump the patch version from its current value in both `.claude-plugin/` manifests and add a top changelog row in `README.md` tagged `0114_06`; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: installer and changelog readers]

## 5. Verification

- [x] 5.1 Verify: `npx -y openspec validate 0114_06_full-continues-brainstorm-halt --strict` passes and `node scripts/ptp-test.js 0114_06_full-continues-brainstorm-halt` exits 0.
