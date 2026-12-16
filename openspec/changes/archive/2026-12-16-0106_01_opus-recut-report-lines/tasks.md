## 1. `skills/ptp-full`

Transcribe each text block from `design.md` exactly.  `count <file> "<p>"` means, from the repo root: `node -e "const t=require('fs').readFileSync(process.argv[1],'utf8').replace(/\s+/g,' ');console.log(t.split(process.argv[2]).length-1)" <file> "<p>"`.

- [x] 1.1 Append `design.md`'s *Report outcomes* section to the end of `skills/ptp-full/references/opus-recut.md`; verify: `count skills/ptp-full/references/opus-recut.md "## Report outcomes"` and `count skills/ptp-full/references/opus-recut.md "kept opus child of split parent <X>"` each print 1, and `git diff --numstat -- skills/ptp-full/references/opus-recut.md` shows 0 deleted lines. [prose-exempt: ptp-full skill readers]
- [x] 1.2 Replace the last sentence of `skills/ptp-full/SKILL.md:215` with `design.md`'s text; verify: `count skills/ptp-full/SKILL.md "so it reports and recommends nothing"` prints 0 and `count skills/ptp-full/SKILL.md "no section but *Opus re-cut* names it"` prints 1. [prose-exempt: ptp-full skill readers]
- [x] 1.3 Terminal report names every auto re-cut slice: replace the closing clause at `skills/ptp-full/SKILL.md:303-304` with `design.md`'s text; verify: `count skills/ptp-full/SKILL.md "is not named. Silence here"` prints 0 and `count skills/ptp-full/SKILL.md "is named in no section but *Opus re-cut*. Silence here"` prints 1. [prose-exempt: ptp-full skill readers]
- [x] 1.4 Opus re-cut outcome, also for a phase A run whose slice is not explicitly opus-rated: insert `design.md`'s **Opus re-cut** bullet after the *Auto re-cut slices* bullet; verify: `count skills/ptp-full/SKILL.md "**Opus re-cut**"`, `count skills/ptp-full/SKILL.md "<d> did not run, <c> not checked"` and `count skills/ptp-full/SKILL.md "(never rendered when none did)"` each print 1. [prose-exempt: ptp-full skill readers]

## 2. README and manifests

- [x] 2.1 In `README.md:210` and `README.md:211`, replace `and a declined attempt is a no-op` with `design.md`'s row text; verify: `grep -c "a declined attempt is a no-op; once Phase A starts, the final report has an" README.md` prints 2. [prose-exempt: README readers]
- [x] 2.2 Insert `design.md`'s `0.42.0` row directly above the `| **0.41.1** |` row; verify: `grep -n '^| \*\*0\.42\.0\*\*' README.md` prints line 395 and `grep -n '^| \*\*0\.41\.1\*\*' README.md` prints line 396. [prose-exempt: changelog readers]
- [x] 2.3 Change `"0.41.1"` to `"0.42.0"` at `.claude-plugin/plugin.json:4` and `.claude-plugin/marketplace.json:11`; verify: `node -e "const a=require('./.claude-plugin/plugin.json').version,b=require('./.claude-plugin/marketplace.json').plugins[0].version;if(a!=='0.42.0'||b!==a)process.exit(1)"` exits 0. [prose-exempt: plugin installer readers]

## 3. Verification

- [x] 3.1 Check the diff scope: `git diff --name-only` outside `openspec/` names exactly `README.md`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `skills/ptp-full/SKILL.md` and `skills/ptp-full/references/opus-recut.md`, and `git diff --numstat -- .claude-plugin` prints `1 1` for each manifest. An uncommitted `.gitignore` change predates this change and is expected.
- [x] 3.2 Run the checks: `npx -y openspec validate 0106_01_opus-recut-report-lines --strict` passes; `node scripts/check-prompt-budgets.js` prints exactly the 8 baseline `backlog-add-multiple` / `backlog-draft-to-ready` violations and no `skills/ptp-full` line; `node scripts/ptp-superpowers-invocation-gate.js` prints `PASS`.
