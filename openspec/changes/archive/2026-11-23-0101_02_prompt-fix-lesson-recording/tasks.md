## 1. Append operation

- [x] 1.1 `scripts/ptp-learn.js` self-test: add the design.md *Self-test cases*, failing first; verify: `node scripts/ptp-learn.js --self-test` fails on exactly those cases, `append-format` and `git-no-git` included.
- [x] 1.2 Same file: implement `--append <input.json>` per design.md *Append* (validation, mode check, id, origin via `deriveSlug`, writes, JSON output), export `LESSON_HEADING_RE`, and drop `--append` from `usage-reserved-operation`; export `findGitRoot` from `scripts/ptp-resolve-workspace.js` if absent; verify: `node scripts/ptp-learn.js --self-test` passes every `append-*` case and `heading-re-export`.
- [x] 1.3 Same file: run the read-only `git check-ignore -q --` report and the write-failure exit 1; verify: `node scripts/ptp-learn.js --self-test` exits 0 with `git-ignored`, `git-not-ignored` and `git-no-git` passing, and `grep -cE "git (add|commit)" scripts/ptp-learn.js` prints 0.

## 2. Skill text

- [x] 2.1 `skills/ptp-learn/SKILL.md`: add `## Lesson format` (heading regex named `LESSON_HEADING_RE`, fields, blocks, `> ` prefix, origin) and `## Append` (invocation, output, git cases) sections; verify: `grep -cF "## Lesson [0-9]{8}T[0-9]{6}Z-[0-9a-f]{6}" skills/ptp-learn/SKILL.md` prints at least 1. [prose-exempt: ptp-learn readers]
- [x] 2.2 `skills/ptp-prompt-draft/SKILL.md`: add `## Lesson recording` per design.md *Data flow*, its `--workspace` rule included, citing `ptp-learn`; prompt-fix steps 2-4 point to it; verify: `grep -c "Lesson insights" skills/ptp-prompt-draft/SKILL.md` prints at least 1. [prose-exempt: ptp-prompt-draft readers]
- [x] 2.3 Same file: the no-file statements at :16-17, :22-23, :29-31, :66, :107-108 exempt only `/ptp:prompt-fix`'s lesson append when `learning-mode` is not `off`, not `/ptp:prompt`'s :51-52 or :89; replace "no-file" at :3 by one word; guard reasons at :27-28, :81-83, :102-103 name `.claude/ptp/` tool state; verify: `grep -c "learning-mode" skills/ptp-prompt-draft/SKILL.md` prints at least 5. [prose-exempt: ptp-prompt-draft readers]
- [x] 2.4 `commands/prompt-fix.md:17-18`: "write no file unless `learning-mode` is not `off`", and drop ", since nothing is persisted"; `skills/ptp-branch-guard/SKILL.md:22`: add `prompt-fix` to the utility-writes exemption (only `.claude/ptp/learnings.md` tool state); verify: `grep -c "prompt-fix" skills/ptp-branch-guard/SKILL.md` prints at least 1. [prose-exempt: command and guard readers]

## 3. Release

- [x] 3.1 `README.md:208` and `:333`: prompt-fix writes no file unless `learning-mode` is not `off`, then records a lesson; bump `.claude-plugin/plugin.json` and `marketplace.json` to the next minor version after the current one; add its changelog row above the top row, tagged `0101_02`; verify: `node -e` asserts both versions equal. [prose-exempt: README readers]

## 4. Verification

- [x] 4.1 `npx -y openspec validate 0101_02_prompt-fix-lesson-recording --strict` passes; `node scripts/ptp-test.js 0101_02_prompt-fix-lesson-recording` reports no `prompt-budgets` violation beyond the pre-existing ones and every other step passes.
