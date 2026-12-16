## 1. Change selector

- [x] 1.1 `skills/ptp-change-selector/SKILL.md` §1 (after line 51): add an "Epic container" paragraph defining story path exactly `00`, the name `XXXX_00_<slug>` with the epic's slug, and "not an active change"; verify: `grep -c 'XXXX_00_<slug>'` on the file prints at least 1. [prose-exempt: change-selector consumers]
- [x] 1.2 Same file §3 (lines 109-141) and §5 Role B (line 239): step 1 drops containers from non-bare-id forms and empty-selector defaults; bare id still matches; add the consumer guard and the `0083_05`/`0083_06` extension points per `design.md`; verify: `grep -ciE 'epic container'` prints at least 3; `0083_05` and `0083_06` each grep at least once. [prose-exempt: change-selector consumers]
- [x] 1.3 Same file §4 (lines 160-166): add `openspec/epics_00/` candidates with the `YYYY-MM-DD-` prefix stripped, and note that a `_00` folder counts; verify: `grep -c 'epics_00'` prints at least 1. [prose-exempt: epic-allocating producers]

## 2. Artifact contract

- [x] 2.1 `skills/ptp-artifact-contract/SKILL.md`: append §6 "Epic container" after line 173 listing allowed files (`prompt.md`, `brainstorm.md`, `analysis.md`, `stages/`) and forbidden ones (`proposal.md`, `design.md`, `tasks.md`, `specs/`, `effort.md`, `.openspec.yaml`), and that each file keeps the §4 rules plus its §1 row where one exists; leave §1 untouched; verify: `grep -c '^## 6. Epic container'` prints 1. [prose-exempt: ptp artifact writers]

## 3. Linter

- [x] 3.1 `scripts/ptp-compact-lint.js` (`lintChange`, line 389): skip a directory whose base name has story path exactly `00`, before the contract gate and `--assume-contract`, returning `contract: 'container'`, `skipped: true`; `printText` (line 739) prints a container line; verify: new `tests/cli/compact-lint.json` cases `container-skipped-with-assumed-contract`, `container-skipped-by-path`, `story-folder-still-linted` pass under `node scripts/ptp-skill-behavior-tests.js`.

## 4. Listing sites

- [x] 4.1 Cite the §3 container skip where the empty default runs `npx -y openspec list`: `skills/ptp-full-apply/SKILL.md:54`, `commands/review-plan.md:66`, `commands/codex-review-plan.md:50`, `commands/archive.md:30`; verify: `grep -c '_00'` prints at least 1 in each file. [prose-exempt: empty-selector runs]
- [x] 4.2 `skills/ptp-backlog-continue/SKILL.md` lines 318 and 547: exclude the epic container `<prefix>_00_<slug>` from both per-epic folder walks; verify: `grep -c '<prefix>_00_'` prints at least 2. [prose-exempt: backlog continue runs]
- [x] 4.3 `skills/ptp-full-apply/SKILL.md` explicit-ids bullet (line 51, anchor "Explicit `change-ids`"): STOP on a `_00` container id with the §3 guard message, since this list skips §3; verify: `grep -c '_00'` on the file prints at least 2. [prose-exempt: full-apply runs]

## 5. Verification

- [x] 5.1 Final check over the files above: `node scripts/ptp-skill-behavior-tests.js` exits 0; `node scripts/check-prompt-budgets.js` reports no line naming a file this change edited that it did not report before; `npx -y openspec validate 0083_02_epic-container-definition --strict` passes.
