## 1. Owner skill

- [x] 1.1 `skills/ptp-learn/SKILL.md`: add `Owns command: /ptp:learn` if absent, and a `/ptp:learn` section with `design.md` Data flow steps 1-4, the off report saying to set `learning-mode` via `/ptp:config`, the three opt-in values and the global layer; verify: `grep -c "Owns command: /ptp:learn"` prints 1 and the section names `/ptp:config` and `learning-mode`. [prose-exempt: /ptp:learn outer session]
- [x] 1.2 Same section: the main run at the `prompt` family target or valid `model:` override; its prompt carries the paste and 0101_02's `## Lesson insights` request (`skills/ptp-prompt-draft/SKILL.md`) as text; it returns a lesson or `unsplittable` and writes no file; verify: grep finds `unsplittable` and `family-default-target.md` in the section. [prose-exempt: /ptp:learn main run]
- [x] 1.3 Same section: the verbatim check (LF, trimmed, both present, distinct), the append with source `learn` using the operation name the skill documents, the relayed lesson id, paths, fallback and git report, no retry, no read-back, and states `recorded`/`learning off`/`not recorded`; verify: grep finds all three states. [prose-exempt: /ptp:learn outer session]

## 2. Command and router

- [x] 2.1 Create `commands/learn.md` like `commands/prompt-fix.md`: `description` per `design.md`; `## Arguments` (the paste, optional `model:` token); `## Owner` invoking `ptp-learn`; `## Report` (states, lesson id, paths, git report, failures, next command, no change id) ending with the spec's size-line sentence verbatim; verify: `node scripts/check-prompt-budgets.js` and `node scripts/check-learnings-size-line.js` name no `commands/learn.md` finding. [prose-exempt: command readers]
- [x] 2.2 `skills/ptp/SKILL.md`: add the row mapping `commands/learn.md` to `skills/ptp-learn/SKILL.md`, in sorted position; verify: `node scripts/check-prompt-budgets.js --list-ordinary` prints `commands/learn.md	skills/ptp-learn/SKILL.md`. [prose-exempt: router readers]

## 3. Cross-skill registration

- [x] 3.1 Append `/ptp:learn` to the `prompt` family row in `skills/ptp-config/SKILL.md` (:691) and `skills/ptp-run-at-model/references/family-default-target.md` (:15); verify: `grep -c "/ptp:learn"` prints at least 1 in each file. [prose-exempt: config and family readers]
- [x] 3.2 Add `/ptp:learn` to `skills/ptp-run-at-model/SKILL.md` :277-282 (with `commands/learn.md` / `skills/ptp-learn/SKILL.md`), :361, the :128 audit row (command and `ptp-learn`), and `references/codex-model-token.md` :12-13; verify: `grep -c "/ptp:learn"` prints at least 3 in SKILL.md and 1 in the reference. [prose-exempt: model-dispatch readers]
- [x] 3.3 `skills/ptp-branch-guard/SKILL.md`: in the :22 utility-writes list, add `learn` directly after the `prompt-fix` entry 0101_02 adds, with the spec's reason, leaving 0101_02's wording unchanged; verify: ``grep -c '`learn`' skills/ptp-branch-guard/SKILL.md`` prints at least 1 and `grep -c "prompt-fix"` still prints at least 1. [prose-exempt: ptp-branch-guard readers]

## 4. Release

- [x] 4.1 `README.md`: a `/ptp:learn "<paste>"` row after `/ptp:prompt-write-to-backlog` (:210) saying it records one lesson and writes nothing under `off`; a quick-reference line under :334; `/ptp:learn` in the `model:` and `codex-model:` rows (:145-146); `ptp-learn` in the Skills list if absent; verify: `grep -c "/ptp:learn" README.md` prints at least 4. [prose-exempt: README readers]
- [x] 4.2 Bump `.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` to the next minor after the current one; add a changelog row above the top row, tagged `0101_06`; verify: `node -e` asserts both versions match and `grep -cF "**<new>**" README.md` prints 1. [prose-exempt: plugin installer and changelog readers]

## 5. Verification

- [x] 5.1 `npx -y openspec validate 0101_06_learn-command --strict` passes; `node scripts/ptp-test.js 0101_06_learn-command` fails only on the 8 pre-existing `prompt-budgets` violations, and its size-line marker step passes for `commands/learn.md`.
