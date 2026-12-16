Line numbers are pre-0083_01..04; locate each site by its quoted anchor.

## 1. Selector

- [x] 1.1 `skills/ptp-change-selector/SKILL.md` §3 (lines 137-139, the archive extension point 0083_02 adds, anchor "0083_05"): replace that extension-point sentence with the archive-family resolution — covered epics, `epic:XXXX`/bare-container/`epic:all` STOP rules, story selectors, empty default; verify: `grep -c 'closing step'` prints at least 1, `grep -c 'archive-and-merge-to-master'` at least 1, and `grep -c '0083_05'` prints 0. [prose-exempt: archive-family commands]

## 2. `/ptp:archive`

- [x] 2.1 `commands/archive.md` line 14 (anchor "Resolve `$ARGUMENTS` as a change selector") cites the §3 archive-family resolution; step 5 line 74 (anchor "**Confirm the action**") lists planned container moves; verify: `grep -c 'container'` prints at least 2. [prose-exempt: archive runs]
- [x] 2.2 Same file, after anchor "If `$ARGUMENTS` resolved to more than one change": add step 8 "Close epic containers" carrying design.md's closing-step decisions, including the branch guard and steps 3-4 STOPs ending only the story loop; verify: `grep -c '^8\. \*\*Close epic containers'` prints 1, `grep -c 'epics_00'` at least 2. [prose-exempt: archive runs]
- [x] 2.3 Same file, hard rules lines 103-105 (anchor "its only writes are the"): add the container move to the allowed writes; verify: `grep -A3 'only writes are the' commands/archive.md | grep -c container` prints at least 1. [prose-exempt: archive runs]

## 3. Archive-force

- [x] 3.1 `skills/ptp-archive-force/SKILL.md`: `## Inputs` gains `covered-epics` (§3 archive-family candidates); scope confirmation lines 35-41 (anchor "Print the full resolved id list") lists lone-container epics; new "Closing step" section before `## Reporting` cites `/ptp:archive` step 8, run after the main run; end-of-run summary adds container lines; verify: `grep -c 'step 8'` prints at least 1. [prose-exempt: archive-force runs]

## 4. Combined flows

- [x] 4.1 `skills/ptp-archive-and-deploy/SKILL.md`: after anchor "Phase A also inherits `/ptp:archive`'s post-success" add the closing step; each Phase A "STOP the whole command" ends the story loop instead; the gate (anchor "Phase B (deploy) runs **only if every**") keys on stories only; terminal report adds container lines; verify: `grep -c 'step 8'` prints at least 2. [prose-exempt: archive-and-deploy runs]
- [x] 4.2 `skills/ptp-archive-and-merge-to-master/SKILL.md`: the same four edits (anchors "Phase A also inherits", "STOP the whole command", "Phase B (merge) runs **only if every**", "## Terminal report"); verify: `grep -c 'step 8'` prints at least 2. [prose-exempt: archive-and-merge-to-master runs]

## 5. README

- [x] 5.1 `README.md` line 248 (anchor "`/ptp:archive <selector>`"): append that a closed epic's `_00` container then moves to `openspec/epics_00/`; add no changelog row and no version change; verify: `grep -c 'epics_00' README.md` prints at least 1. [prose-exempt: README readers]

## 6. Verification

- [x] 6.1 Final check over the files above: `node scripts/ptp-skill-behavior-tests.js` exits 0; `node scripts/check-prompt-budgets.js` reports no line naming an edited file it did not report before; `npx -y openspec validate 0083_05_container-archive-closing-step --strict` passes.
