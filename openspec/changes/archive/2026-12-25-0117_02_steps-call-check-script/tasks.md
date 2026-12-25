`ROLE` is `scripts/ptp-apply-role-tests.js`.  `BEHAVIOR` is `scripts/ptp-skill-behavior-tests.js`.  `LOOP` is `skills/ptp-review-loop`.

`design.md` holds the calls, the fallbacks, the row rules and the test texts.

## 1. Checks first

- [x] 1.1 Verify that `scripts/ptp-check.js` exists: a `--workspace <root> --change 0117_02_steps-call-check-script` run prints a `validate:` line, a `lint:` line and word-count rows, and the same run with `--sizes-only` prints only rows; verify: read both outputs, and stop when one differs.
- [x] 1.2 Add the `0117_02` assertions of `design.md` § Checks to `ROLE`; verify: `node ROLE` fails on exactly the new rows and on no older one.
- [x] 1.3 Add the six assertions of `design.md` § Checks to `LOOP/behavior-tests.md`; verify: `node BEHAVIOR` fails on exactly the ids `check-call-main-pass`, `check-call-codex-pass`, `check-call-verify`, `check-sizes-from-rows`, `check-sizes-only-brainstorm` and `check-sizes-only-trim`.

## 2. The plan step

- [x] 2.1 In `commands/plan.md`, make step 4 write `effort.md` and step 5 run the check, with the plan fallbacks and the reruns `design.md` names.  Only a keyed overrun the linter reports binds.  Fix the references to steps 4 and 5; verify: `node ROLE` reports no failure for `commands/plan.md`. [prose-exempt: runs of /ptp:plan]
- [x] 2.2 In `skills/ptp-run-at-model/references/authoring-run-records.md`, change the `plan-run` order and keep the rule that validation passed on the final text.  In `scout-prestep.md` beside it, say "its check script" for "its linter"; verify: `node ROLE` reports no failure for `authoring-run-records.md`. [prose-exempt: plan and scout runs]

## 3. The review commands

- [x] 3.1 In `commands/review-plan.md`, make *Order of the pass* one check call followed by the model pass, with the review fallbacks and the word-count row rule, and change the `main = codex` paragraph to match; verify: `node ROLE` reports no failure for it, and `node scripts/ptp-single-pass-role-tests.js review-plan` exits 0. [prose-exempt: artifact reviewers]
- [x] 3.2 In `commands/codex-review-plan.md`, make step 2 one check call with review fallbacks.  In steps 1, 4 and the hard rules, inline the whole output.  Tell Codex not to run the script and that a word-count row is no finding; verify: `node ROLE` reports no failure for it, and `node scripts/ptp-single-pass-role-tests.js codex-review-plan-cmd` exits 0. [prose-exempt: Codex artifact reviews]
- [x] 3.3 In `commands/review-plan-full.md`, change the Phase 1 and Phase 2 text and the hard rules on per-iteration verification and prompt assembly to the check call; verify: `node ROLE` exits 0. [prose-exempt: dual-reviewer plan reviews]

## 4. The review loop

- [x] 4.1 In `LOOP/SKILL.md`, by replacing text, switch the `artifact` bullets and payload of step (b), the `kind=artifact` line and size measurement of step (h), and the hard rule on caller-side validation.  The `codex` / `brainstorm` bullet skips the check; verify: `node BEHAVIOR` no longer lists the three `check-call-` ids, and `node scripts/check-prompt-budgets.js` exits 0. [prose-exempt: loop runs]
- [x] 4.2 In `LOOP/references/bounded-review.md`, read sizes from the rows, with the sizes-only call for `brainstorm` and the fallback count.  In `LOOP/references/size-repair.md`, measure after a trim with `--sizes-only`; verify: `node BEHAVIOR` exits 0. [prose-exempt: loop runs]

## 5. Release

- [x] 5.1 Change the version from 0.63.0 to 0.64.0 in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and add a top `README.md` changelog row tagged `(0117_02)`; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: changelog readers]

## 6. Verification

- [x] 6.1 Verify the four deltas (`compactness-linter`, `compact-writers`, `review-loop`, `prompt-compaction`): `node scripts/ptp-test.js`, `node scripts/ptp-single-pass-role-tests.js` and `npx -y openspec validate 0117_02_steps-call-check-script --strict` exit 0, and `grep -rn "ptp-compact-lint.js" commands` finds nothing.
