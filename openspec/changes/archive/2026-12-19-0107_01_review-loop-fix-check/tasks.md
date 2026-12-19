`count <file> "<p>"` means, from the repo root: `node -e "const t=require('fs').readFileSync(process.argv[1],'utf8').replace(/\s+/g,' ');console.log(t.split(process.argv[2]).length-1)" <file> "<p>"`.  `E1`–`E14` are the edits in `design.md`.

## 1. Reference file

- [x] 1.1 Create `skills/ptp-review-loop/references/final-pass-fix-check.md` with the text in `design.md` § *The reference file*; verify: `count` on it prints 1 for each of `## The fix diff`, `never taken from`, `codex exec -s read-only`, `The check is not a review cycle` and `Fix check passed on the final round`.

## 2. Skill body

- [x] 2.1 Apply E1–E3 to `skills/ptp-review-loop/SKILL.md`; verify: `count skills/ptp-review-loop/SKILL.md "final-pass-fix-check.md"` prints 3 and `count skills/ptp-review-loop/SKILL.md "Otherwise go back to step (a)."` prints 1.
- [x] 2.2 Apply E4–E9 and E13 to the same file; verify: `count` on it prints 0 for `evidence the change is too large` and `candidate for splitting`, and 1 for each of `Fix check passed on the final round`, `the final-pass fix check leaves nothing open`, `listed but never counted` and `layered config, default 5`.
- [x] 2.3 Check the skill budget; verify: `node scripts/check-prompt-budgets.js` prints no line starting `skills/ptp-review-loop`.

## 3. Other surfaces

- [x] 3.1 Apply E10 to `skills/ptp-review-brainstorm-full/SKILL.md`; verify: `count skills/ptp-review-brainstorm-full/SKILL.md "or a passed final-pass fix check"` prints 1.
- [x] 3.2 Apply E11, E12 and E14 to `skills/ptp-review-loop/references/review-cycle-tally.md`; verify: `count` on it prints 0 for `aborted increment` and `accepted findings still open`, and 1 for `backstop increment past` and `removes it too`.

## 4. Behavior assertions

- [x] 4.1 Add to the json fence of `skills/ptp-review-loop/behavior-tests.md`: requires `iteration == MAX_ITERATIONS[\s\S]{0,200}final-pass-fix-check\.md`; forbids `evidence the change is too large`; and, with `"file": "references/final-pass-fix-check.md"`, requires `never taken from .git diff.` and `The check is not a review cycle`; verify: `node scripts/ptp-skill-behavior-tests.js` exits 0.

## 5. Release

- [x] 5.1 Set `"version"` in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` to the next minor above the value on disk, patch 0; verify: `node -e "const a=require('./.claude-plugin/plugin.json').version,b=require('./.claude-plugin/marketplace.json').plugins[0].version,[,m,p]=a.split('.').map(Number);if(a!==b||p!==0||m<46)process.exit(1)"` exits 0.
- [x] 5.2 Add a README changelog row for that version above the current top row, naming the final-pass fix check, the unchanged default of 5 and `0107_01`; verify: the first `grep -n '^| \*\*[0-9]' README.md` line carries the new version and `0107_01`.

## 6. Verification

- [x] 6.1 Run the checks; verify: `npx -y openspec validate 0107_01_review-loop-fix-check --strict` passes, and `node scripts/ptp-test.js 0107_01_review-loop-fix-check` fails no step other than `prompt-budgets`, whose only violation lines are the existing `commands/backlog-*` ones.
