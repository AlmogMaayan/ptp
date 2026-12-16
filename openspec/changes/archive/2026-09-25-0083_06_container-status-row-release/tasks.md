Line numbers are pre-0083_01..05; locate each site by its quoted anchor.  Apply after 0083_01 to 0083_05.

## 1. Selector

- [x] 1.1 `skills/ptp-change-selector/SKILL.md` §3, at the status extension point 0083_02 adds (anchor "0083_06"): state the `/ptp:status` container resolution per the `change-selector` delta, and make 0083_05's "every other consumer keeps skipping" sentence except `/ptp:status`; verify: `grep -c 'ptp:status' skills/ptp-change-selector/SKILL.md` prints at least 1 and `grep -c '0083_06'` prints 0. [prose-exempt: status runs]

## 2. `/ptp:status`

- [x] 2.1 `commands/status.md` *Inputs* (line 12, anchor "Resolve `$ARGUMENTS` as a change selector"): cite the §3 status container clause; verify: `grep -ci 'container' commands/status.md` prints at least 1. [prose-exempt: status runs]
- [x] 2.2 Same file, Step A (lines 24-38, anchor "#### Step A — Resolve the change folder"): add the container branch per `design.md` (one row, files present, brainstorm marker note, `epics_00` lookup, then skip Steps B-F); verify: `grep -c 'container, not plannable' commands/status.md` prints at least 1 and `grep -c 'epics_00'` at least 1. [prose-exempt: status runs]
- [x] 2.3 Same file, Step B (anchor "#### Step B — Inspect artifacts (read-only)"): an absent `analysis.md` or `brainstorm.md` falls back to the active container per 0083_03's selector lookup (anchor "story first"), notes naming it; verify: `sed -n '/^#### Step B/,/^#### Step C/p' commands/status.md | grep -ci container` prints at least 1. [prose-exempt: status runs]
- [x] 2.4 Same file, *Hard rules* (lines 185-194, anchor "Permitted operations only"): add the container-folder and `openspec/epics_00/<YYYY-MM-DD>-<id>/` reads and "never validate a container"; verify: `grep -A1 'Permitted operations only' commands/status.md | grep -c epics_00` prints 1. [prose-exempt: status runs]

## 3. README

- [x] 3.1 `README.md` "Change ids and selectors", after the row anchored "| *(omitted)* | all active changes": add `### Epic container (_00)` with the points `design.md` lists; verify: `grep -c '^### Epic container' README.md` prints 1 and `sed -n '/^### Epic container/,/^## /p' README.md | grep -cE 'prompt-write|analyze|brainstorm-decompose|epics_00'` prints at least 4. [prose-exempt: README readers]
- [x] 3.2 `README.md` `/ptp:status [change-id]` row (line 262): add that an epic container shows as one "container, not plannable" row; verify: `grep 'ptp:status \[change-id\]' README.md | grep -c container` prints 1. [prose-exempt: README readers]

## 4. Release

- [x] 4.1 `.claude-plugin/plugin.json` line 4 and `.claude-plugin/marketplace.json` line 11: `"version": "0.18.0"` becomes `"0.19.0"`; keep the "PtP — PRD to PR" description; verify: `grep -c '"0.19.0"'` prints 1 in each, `grep -rn '0\.18\.0' .claude-plugin` prints nothing, and `grep -c 'PRD to PR'` prints at least 1 in each. [prose-exempt: plugin loader]
- [x] 4.2 `README.md` changelog: insert one `| **0.19.0** | ... |` row directly above the row anchored "| **0.18.0** |", covering the points `design.md` lists; verify: `grep -c '^| \*\*0\.19\.0\*\*' README.md` prints 1 and the row contains `epics_00` and `/ptp:prd`. [prose-exempt: README readers]

## 5. Verification

- [x] 5.1 Final check over the files above: `node scripts/ptp-skill-behavior-tests.js` exits 0; `node scripts/check-prompt-budgets.js` reports no line naming an edited file it did not report before; `grep -rn '"version"' .claude-plugin` shows only `0.19.0`; `npx -y openspec validate 0083_06_container-status-row-release --strict` passes.
