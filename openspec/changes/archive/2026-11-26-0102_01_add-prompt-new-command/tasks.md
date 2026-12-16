## 1. Held understanding

- [x] 1.1 `skills/ptp-prompt-draft/SKILL.md`: add the `## Held understanding` section per `design.md`; make the state line (:33-34), the `/ptp:prompt-fix` merge (:62-66), the fallback (:76-82, fires whenever nothing is held) and *Run at model* step 5 and :149-151 cite it; verify: `grep -c "held understanding"` prints at least 5 and `grep -c "never fires again"` prints 0. [prose-exempt: ptp-prompt-draft readers]
- [x] 1.2 `skills/ptp-prompt-write/SKILL.md` (:28-29, :45-46, :66, :74 `Source` line per `design.md`, :100-103) and `skills/ptp-prompt-write-to-backlog/SKILL.md` (:14, :18, :26): cite the held understanding instead of listing commands; verify: in both files ``grep -c "prior `/ptp:prompt` / `/ptp:prompt-fix`"`` and `grep -c "/ptp:prompt / /ptp:prompt-fix"` print 0. [prose-exempt: prompt write-command readers]

## 2. Command and skill

- [x] 2.1 Create `skills/ptp-prompt-new/SKILL.md`: the `design.md` description, `Owns command: /ptp:prompt-new`, the *Data flow* steps, the payload invariant, the failure case, the report states, and hard rules (no file, no lesson, no branch guard, no chaining), citing `ptp-prompt-draft` and `ptp-run-at-model` without restating them; verify: `grep -rc "Owns command: /ptp:prompt-new" skills` totals 1. [prose-exempt: ptp-prompt-new readers]
- [x] 2.2 Create `commands/prompt-new.md` like `commands/prompt.md`: `design.md` description and `argument-hint`; `## Arguments`, `## Owner` invoking `ptp-prompt-new`, `## Report` (states, failures, no change id, next command) ending with the size-line sentence; verify: `node scripts/check-learnings-size-line.js` reports 54 command files. [prose-exempt: command readers]
- [x] 2.3 `skills/ptp/SKILL.md`: add the row `commands/prompt-new.md` → `skills/ptp-prompt-new/SKILL.md` after `commands/prompt-fix.md`; verify: `node scripts/check-prompt-budgets.js --list-ordinary` prints that pair and `node scripts/check-prompt-budgets.js` names no `prompt-new` finding. [prose-exempt: router readers]

## 3. Registration

- [x] 3.1 Add `/ptp:prompt-new` after `/ptp:prompt-fix` in the `prompt` family rows of `skills/ptp-config/SKILL.md` (:720) and `skills/ptp-run-at-model/references/family-default-target.md` (:15); verify: `grep -c "/ptp:prompt-new"` prints 1 in each. [prose-exempt: config and family readers]
- [x] 3.2 `skills/ptp-run-at-model/SKILL.md`: add `/ptp:prompt-new` to the `model:` list (:277-283, with `commands/prompt-new.md` / `skills/ptp-prompt-new/SKILL.md`), the `codex-model:` list (:361-362) and the :128 audit row (command and `ptp-prompt-new`); likewise `references/codex-model-token.md` :12-13; verify: `grep -c "prompt-new"` prints at least 3 and 1. [prose-exempt: model-dispatch readers]
- [x] 3.3 `skills/ptp-learn/SKILL.md`: `/ptp:prompt-new` joins the size-line *Where* rule (:76, after the question when one is asked) and the read-back *Callers* (:87, only when it starts a main run), per the `learnings-size-line` and `learnings-read-back` deltas; verify: `grep -c "/ptp:prompt-new"` prints at least 2. [prose-exempt: ptp-learn readers]

## 4. Release

- [x] 4.1 `README.md`: a Prompt row after `/ptp:prompt-fix` (:219) per the `plugin-docs` delta, a quick-reference line (:345), and `/ptp:prompt-new` in the `model:` and `codex-model:` rows (:146-147) and the read-back paragraph (:204); verify: `grep -c "/ptp:prompt-new" README.md` prints at least 5. [prose-exempt: README readers]
- [x] 4.2 Release bump: move `.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` to the next minor (`0.39.0` unless another bump landed) and add a changelog row tagged `0102_01` above the top row; verify: `node -e` asserts both versions match and `grep -cF "**<new>**" README.md` prints 1. [prose-exempt: plugin installer and changelog readers]

## 5. Verification

- [x] 5.1 Verify all of the above: `npx -y openspec validate 0102_01_add-prompt-new-command --strict` passes; `node scripts/check-prompt-budgets.js` prints exactly the 8 baseline `backlog-add-multiple`/`backlog-draft-to-ready` violations; `node scripts/ptp-test.js` fails only `prompt-budgets`; `node scripts/ptp-superpowers-invocation-gate.js` prints `PASS`.
