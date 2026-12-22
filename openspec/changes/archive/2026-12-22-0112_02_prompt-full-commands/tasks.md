## 1. Skill and commands

- [x] 1.1 Create `skills/ptp-prompt-full/SKILL.md`: a 10-25 word description, both `Owns command:` lines, and the data flow, review run, rubric, states and lesson rules of `design.md`, citing `ptp-prompt-draft`, `ptp-review-loop`, `ptp-codex-mode` and `ptp-run-at-model` instead of restating them; verify: `grep -c "^Owns command: /ptp:prompt-" skills/ptp-prompt-full/SKILL.md` prints 2. [prose-exempt: ptp-prompt-full readers]
- [x] 1.2 In the same skill add the Codex work-prompt delivery line for the review run, as `skills/ptp-brainstorm-full/SKILL.md` Phase B, and hard rules: no file but the lesson append and its input, no branch guard, no chaining, no `AskUserQuestion` in a main run; verify: `grep -c "Codex work-prompt delivery" skills/ptp-prompt-full/SKILL.md` prints at least 1. [prose-exempt: ptp-prompt-full readers]
- [x] 1.3 Create `commands/prompt-full.md` and `commands/prompt-fix-full.md` in the shape of `commands/prompt.md`, invoking `ptp-prompt-full`; `## Report` names the states, failures, no change id, the tally, the next command and the size-line sentence; verify: `node scripts/check-learnings-size-line.js` exits 0. [prose-exempt: command readers]
- [x] 1.4 `skills/ptp/SKILL.md`: add one router row per command, both to `skills/ptp-prompt-full/SKILL.md`; verify: `node scripts/check-prompt-budgets.js` exits 0 and its `--list-ordinary` output names both commands. [prose-exempt: router readers]

## 2. Shared contracts

- [x] 2.1 `skills/ptp-prompt-draft/SKILL.md`: in *Held understanding* name both commands, say a `-full` turn establishes the text it relays, even after a failed review, and add `ptp-prompt-full` to the skills using the term; in *Lesson recording* include a correcting `/ptp:prompt-fix-full` turn; verify: `grep -c "prompt-fix-full" skills/ptp-prompt-draft/SKILL.md` prints at least 2. [prose-exempt: ptp-prompt-draft readers]
- [x] 2.2 `skills/ptp-review-loop/SKILL.md`: add both commands' review run to the *Who passes what today* list, as `inline`, and correct its count; verify: `grep -c "/ptp:prompt-fix-full" skills/ptp-review-loop/SKILL.md` prints at least 1 and `check-prompt-budgets.js` exits 0. [prose-exempt: loop readers]
- [x] 2.3 `skills/ptp-codex-mode/SKILL.md`: add both commands and `ptp-prompt-full` to the mode-gated list, and both commands to the *Mode-skip terminal state* sentence; verify: `grep -c "/ptp:prompt-fix-full" skills/ptp-codex-mode/SKILL.md` prints at least 2. [prose-exempt: codex-mode readers]

## 3. Registration

- [x] 3.1 Add both commands to the `prompt` family row of `skills/ptp-config/SKILL.md` and of `skills/ptp-run-at-model/references/family-default-target.md`; verify: `grep -c "/ptp:prompt-fix-full"` prints 1 for each file. [prose-exempt: family readers]
- [x] 3.2 `skills/ptp-run-at-model/SKILL.md`: add both commands to the `model:` and `codex-model:` caller lists and, with `ptp-prompt-full`, to the `opus.high` audit row; add both to the list in `references/codex-model-token.md`; verify: `grep -c "/ptp:prompt-fix-full"` prints at least 3 and 1. [prose-exempt: model-dispatch readers]
- [x] 3.3 `skills/ptp-branch-guard/SKILL.md`: add `prompt-full` to the read-only no-guard list, and `prompt-fix-full` beside `prompt-fix` in the utility-write list; verify: `grep -c "prompt-fix-full" skills/ptp-branch-guard/SKILL.md` prints 1. [prose-exempt: branch-guard readers]
- [x] 3.4 `skills/ptp-learn/SKILL.md`: add both commands to the size-line *Where* rule and to *Callers* (restatement run only), their review run to *Excluded runs*, and `/ptp:prompt-fix-full` to *Timing*; name it as a second recording command in `skills/ptp-prompt-new/SKILL.md` *No lesson*; verify: `grep -c "/ptp:prompt-fix-full"` prints at least 3 and 1. [prose-exempt: ptp-learn readers]

## 4. Release

- [x] 4.1 `README.md`: two Prompt rows after `/ptp:prompt-new`, one quick-reference line, both commands in the `model:` and `codex-model:` switch rows and the read-back paragraph, and `ptp-prompt-full` in the Skills list; verify: `grep -c "/ptp:prompt-fix-full" README.md` prints at least 5. [prose-exempt: README readers]
- [x] 4.2 Move `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` to the next minor version (`0.53.0`) and add its changelog row, tagged `0112_02`, above the top row; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: installer and changelog readers]

## 5. Verification

- [x] 5.1 Verify the whole change: `npx -y openspec validate 0112_02_prompt-full-commands --strict` passes, `node scripts/ptp-test.js 0112_02_prompt-full-commands` exits 0, and `node scripts/ptp-superpowers-invocation-gate.js` prints `PASS`.
