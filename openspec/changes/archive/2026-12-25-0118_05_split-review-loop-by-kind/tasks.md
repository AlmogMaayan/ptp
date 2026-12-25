`LOOP` is `skills/ptp-review-loop`.  `ROLE` is `scripts/ptp-apply-role-tests.js`.  `BEHAVIOR` is `scripts/ptp-skill-behavior-tests.js`.  `TMP` is a new folder outside the repository.

`design.md` holds the headings, moves, checks and word count rule.

## 1. Before the split

- [x] 1.1 Verify that the lower slices are in: `scripts/ptp-stage-record.js` has a `tally` job, and `LOOP/references/code-marker-fingerprint.md` is gone.  Copy `LOOP` to `TMP`, and print the "before" words for each kind; verify: read the output, and stop when a slice is missing.
- [x] 1.2 Move and add the checks of `design.md` § Checks in `LOOP/behavior-tests.md`; verify: `node BEHAVIOR` fails on the moved and new ids, and on no other id.
- [x] 1.3 Add the `0118_05` rows of `design.md` § Checks to `ROLE`; verify: `node ROLE` fails on exactly the new rows.

## 2. The kind files

- [x] 2.1 Create `LOOP/references/code-kind.md` with the six headings and the code text of the table of moves; verify: `node BEHAVIOR` lists no failure for `kind-key-code` and `kind-no-apply`. [prose-exempt: code review runs]
- [x] 2.2 Create `LOOP/references/artifact-kind.md` the same way; verify: `node BEHAVIOR` lists no failure for the three `check-call-` ids, `kind-key-artifact` and `kind-no-plan`. [prose-exempt: plan review runs]
- [x] 2.3 Create `LOOP/references/brainstorm-kind.md` the same way; verify: `node BEHAVIOR` lists no failure for an id whose file is `references/brainstorm-kind.md`. [prose-exempt: brainstorm review runs]
- [x] 2.4 Add `## Finding key` to `LOOP/references/prompt-kind.md` and delete `LOOP/references/stable-finding-key.md`; verify: `node BEHAVIOR` lists no failure for `kind-key-prompt`, and the deleted file is absent. [prose-exempt: prompt review runs]

## 3. The shared file

- [x] 3.1 In `LOOP/SKILL.md`, remove the moved text and the repeats, make the askers in the heading table of `design.md` point at the kind file, and rewrite the section index; verify: `node BEHAVIOR` and `node scripts/check-prompt-budgets.js` exit 0. [prose-exempt: every review run]
- [x] 3.2 Verify that no kind lost a rule: per kind, a script in `TMP` lists every sentence, table row and code line of the 1.1 copy of `SKILL.md`, `prompt-kind.md` and `stable-finding-key.md` that `LOOP/SKILL.md` plus that kind's file lack; verify: each binds only other kinds, is an old pointer or trigger, or stands there reworded, else restore it.

## 4. Citations

- [x] 4.1 In `agents/ptp-review.md`, cite the shared steps and `references/code-kind.md`, for the marker's code fields too; verify: `node ROLE` lists no failure for it, and `wc -w` gives at most 1,500. [prose-exempt: the ptp-review agent]
- [x] 4.2 Name the kind file in `commands/review-plan.md`, `commands/review-full.md`, `commands/review-plan-full.md`, `skills/ptp-review-brainstorm-full/SKILL.md`, and, below the unchanged owner line, the four loop commands; verify: `node ROLE` lists no failure for them, and `node scripts/check-prompt-budgets.js` exits 0. [prose-exempt: review commands]
- [x] 4.3 In `skills/ptp-skill-contract/SKILL.md`, name `references/<kind>-kind.md` at all three places that give key computation to the loop skill; verify: `node ROLE` exits 0. [prose-exempt: review skill authors]
- [x] 4.4 Verify the remaining citations: `grep -rnE "stable-finding-key|dispatch bullet" agents commands skills scripts workflows` finds only the `kind-no-old-key-file` check, and `grep references/prompt-kind.md skills/ptp-prompt-full/SKILL.md` finds a line.

## 5. Release

- [x] 5.1 Set version 0.69.0 in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`.  Add a top `README.md` changelog row tagged `(0118_05)` with the words before and after for each kind, on a run with findings; verify: `node scripts/check-version-consistency.js` exits 0, and `wc -w` gives the row's "after" numbers, each at least 700 below "before". [prose-exempt: changelog readers]

## 6. Verification

- [x] 6.1 Verify the four deltas (`prompt-compaction`, `skill-contract`, `review-loop`, `manual-task-rubric`): `node scripts/ptp-test.js`, `node scripts/ptp-single-pass-role-tests.js` and `npx -y openspec validate 0118_05_split-review-loop-by-kind --strict` exit 0.
