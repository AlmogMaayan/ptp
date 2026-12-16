## 1. Terminal report names every auto re-cut slice

Edit only the `**Auto re-cut slices**` bullet under `## Terminal report` in `skills/ptp-full/SKILL.md`, keeping its hard-wrapped style.  `count "<p>"` means, from the repo root: `node -e "const t=require('fs').readFileSync('skills/ptp-full/SKILL.md','utf8').replace(/\s+/g,' ');console.log(t.split(process.argv[1]).length-1)" "<p>"`.

- [x] 1.1 Render condition: insert the text below right after `whenever any auto re-cut ran during this invocation`, before ` (never rendered when none did)`; verify: `count "fallback or failed attempt included (never rendered when none did)"` prints 1. [prose-exempt: ptp-full terminal-report readers]
  ```
  , an `opus` fallback or failed attempt included
  ```
- [x] 1.2 Trigger names: replace the span from `` — `NEEDS SPLIT` for the planner trigger`` through ``for the budget trigger —`` with the text below; verify: `count "for the opus trigger (defined in"` prints 1, `count "or the budget halt's terminal state verbatim"` prints 0, and `node -e "require('fs').accessSync('skills/ptp-full/references/opus-recut.md')"` exits 0. [prose-exempt: ptp-full terminal-report readers]
  ```
  — `NEEDS SPLIT` for the planner trigger, the budget halt's terminal state verbatim
  (`ARTIFACT BUDGET EXCEEDED` / `PHASE 2 ARTIFACT BUDGET EXCEEDED`) for the budget trigger, or `opus`
  for the opus trigger (defined in `skills/ptp-full/references/opus-recut.md`) —
  ```
- [x] 1.3 Opus split, fallback and failed attempt: insert the text below right after `never summarized or re-derived.`; verify: `count "each child's own apply rating from that report"` and `count "neither split nor fell back, and did not STOP the run"` each print 1. [prose-exempt: ptp-full terminal-report readers]
  ```
  For an `opus` split, also relay each child's own apply rating from that report, and mark **kept**
  each successfully planned child rated `opus` or whose `proposal.md` `## Build state` declares
  `RED`. Name each `opus` fallback (its id, kept at its rating) and each failed `opus` attempt — one
  that reached `/ptp:plan-multiple`, neither split nor fell back, and did not STOP the run — with its
  id and the reason the re-cut reported.
  ```
- [x] 1.4 No manual re-cut for opus: insert the text below right after `names the fallback manual command.`, before `Silence here`; verify: `count "is named as a stopped lineage or recommends"` prints 1 and `count "Silence here would hide exactly the"` prints 1. [prose-exempt: ptp-full terminal-report readers]
  ```
  No `opus` decline, fallback or failed attempt is named as a stopped lineage or recommends
  `/ptp:plan-multiple <id>`, and a decline that never reached `/ptp:plan-multiple` is not named.
  ```

## 2. Verification

- [x] 2.1 Run the checks; verify: `npx -y openspec validate 0103_04_opus-recut-report --strict` passes; `node scripts/check-prompt-budgets.js` prints exactly the 8 baseline `backlog-add-multiple` / `backlog-draft-to-ready` violations and no `skills/ptp-full` line; `node scripts/ptp-test.js 0103_04_opus-recut-report` fails only its `prompt-budgets` step.
