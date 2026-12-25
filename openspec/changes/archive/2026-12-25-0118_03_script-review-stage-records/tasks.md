`ROLE` is `scripts/ptp-apply-role-tests.js`.  `BEHAVIOR` is `scripts/ptp-skill-behavior-tests.js`.  `LOOP` is `skills/ptp-review-loop`.

`design.md` holds the call, the rules each site keeps, and the check texts.

## 1. Checks first

- [x] 1.1 Verify `scripts/ptp-stage-record.js` in a temp folder outside the workspace: `write` works for `plan` with `dispatch` under `fix`, for `brainstorm`, and for `code` with a `gateState`; `--update` keeps other fields; `--update` without a record, and `code` with a `fingerprint` field, exit non-zero; verify: read outputs and files, and stop when one differs.
- [x] 1.2 Add the `(0118_03)` rows of `design.md` § Checks to `ROLE`; verify: `node ROLE` fails on new rows only, and on every new row.
- [x] 1.3 Add the six assertions of `design.md` § Checks to `LOOP/behavior-tests.md`; verify: `node BEHAVIOR` fails on exactly the ids `stage-script-call`, `stage-no-own-script`, `stage-no-temp-steps`, `stage-no-old-example`, `stage-no-fingerprint-file` and `stage-skip-rules-cite-spec`.

## 2. The review loop

- [x] 2.1 In `LOOP/SKILL.md`, rewrite section "Review-convergence marker" per `design.md` § *The call* and § *What the loop skill keeps*, leaving "Combined review tally" and the `reviewTally` row as they are; verify: `node BEHAVIOR` no longer lists `stage-script-call`, `stage-no-own-script` or `stage-no-old-example`. [prose-exempt: review loop runs]
- [x] 2.2 In `LOOP/SKILL.md`, shorten both "Marker write" paragraphs and the marker-writing hard rule to match, and drop the fingerprint line of the section index; verify: `node BEHAVIOR` lists only `stage-skip-rules-cite-spec`. [prose-exempt: review loop runs]
- [x] 2.3 Delete `LOOP/references/code-marker-fingerprint.md`.  In `code-marker-skip-eligibility.md` beside it, cite the `review-loop` spec requirement "The code review-convergence marker carries a content fingerprint" wherever it names the deleted section; verify: `node BEHAVIOR` exits 0 and the file is gone. [prose-exempt: readers of the skip rules]

## 3. The other writers

- [x] 3.1 In `commands/review-full.md`, replace the `kind` and `fingerprint` bullets and the combined-write paragraph with the script call.  Keep the no-marker paragraph, the Phase 1 cap write and the hard rules; verify: `node ROLE` lists no failure for it. [prose-exempt: dual-reviewer code reviews]
- [x] 3.2 Do the same for the combined-write paragraphs of `commands/review-plan-full.md` and `skills/ptp-review-brainstorm-full/SKILL.md`; verify: `node ROLE` lists no failure for either. [prose-exempt: dual-reviewer plan and brainstorm reviews]
- [x] 3.3 In `commands/review-fix.md`, switch step 7 and the marker hard rule to the script call.  Drop the `timestamp` bullet, and keep every synthesized value and the no-record rule for a code review; verify: `node ROLE` lists no failure for it. [prose-exempt: runs of /ptp:review-fix]
- [x] 3.4 In `agents/ptp-review.md`, switch the `stages/code.json` paragraph to a `Bash` script call, drop the fingerprint steps and make `reviewers` name phases.  Keep both no-marker cases and the returned JSON; verify: `node ROLE` lists no failure for it, and `node scripts/check-prompt-budgets.js` exits 0. [prose-exempt: ptp-review agents]
- [x] 3.5 In `skills/ptp-full/references/narrow-recheck.md`, rewrite "The marker after a failed recheck" per `design.md` § *The failed recheck*; verify: `node ROLE` lists no failure for it. [prose-exempt: outer sessions of the full flow]
- [x] 3.6 In `skills/ptp-full-apply/SKILL.md`, cut the marker paragraph to: each converged story leaves a code record of its own path set, no command reads it to skip a review, and it adds no report column or workflow argument; verify: `node ROLE` exits 0. [prose-exempt: full-apply sessions]

## 4. Release

- [x] 4.1 Set the version to 0.67.0 in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and add a top `README.md` changelog row tagged `(0118_03)`; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: changelog readers]

## 5. Verification

- [x] 5.1 Verify the `review-loop` and `stage-records` deltas: `node scripts/ptp-test.js`, `node scripts/ptp-single-pass-role-tests.js` and `npx -y openspec validate 0118_03_script-review-stage-records --strict` exit 0.  `grep -rnE "code-marker-fingerprint|atomic write-temp|atomic write protocol" agents commands skills --include=*.md --exclude=behavior-tests.md` finds nothing.
