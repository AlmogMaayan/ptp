Locate every edit by its quoted text, never by line number, and never revert 0096_01's wording (design D4).

## 1. `/ptp:archive`

- [x] 1.1 `commands/archive.md`: reword the *Steps* framing ("non-interactive, already-confirmed", "the two interactive confirmations"), step 3 ("confirmation payload", "so the confirmation can state") and the step 6 title per design D1; verify: `grep -c "already-confirmed\|confirmation payload\|interactive confirmations" commands/archive.md` prints 0. [prose-exempt: outer session running /ptp:archive]
- [x] 1.2 Same file: rewrite steps 4 and 5 as the review-assumed-clean notice and action summary notice of design D1, keeping both numbers; verify: `grep -c "ask the user to confirm\|Proceed once confirmed" commands/archive.md` prints 0 and `grep -c "Review-assumed-clean notice\|Action summary notice" commands/archive.md` prints at least 2. [prose-exempt: outer session running /ptp:archive]
- [x] 1.3 Same file: step 7's "next story's confirmations", the loop's "A step 3 or step 4 STOP", and the hard rules "**Never** archive a change with unchecked" and "The archive gates are exactly" per design D1; verify: `grep -c "review-clean\|step 4 STOP\|Critical/High" commands/archive.md` prints 0. [prose-exempt: outer session running /ptp:archive]

## 2. Combined skills

- [x] 2.1 `skills/ptp-archive-and-deploy/SKILL.md` and `skills/ptp-archive-and-merge-to-master/SKILL.md`: Purpose "its outer-session confirmations", Phase A step 1 (from "Outer session (interactive" to its "do **not**" sentence) and step 2's "already-confirmed" per design D2; verify: each file's `grep -c "review-clean confirmation\|already-confirmed\|Severity threshold"` prints 0. [prose-exempt: outer session running the combined archive commands]
- [x] 2.2 Both files: delete convergence mode (b) and mode (a)'s "`c`'s confirmations", re-letter (c) as (b), update the terminal report, delete "Interactive confirmations stay outer", and reword the "Archive gates reused unweakened" and "Archive-convergence gate" bullets per design D2; verify: each file's `grep -c "mode (c)\|confirmations\|gate/confirmation\|declined\|review-clean"` prints 0. [prose-exempt: outer session running the combined archive commands]

## 3. Other surfaces

- [x] 3.1 `skills/ptp-backlog-continue/SKILL.md`: "already-confirmed archive operation", the paragraph "A second consequence of staying outer", both bullets under "### Driving `/ptp:archive`" and their lead-in, the issue-text precedent at "confirmations reachable", and the row "the archive gates, the confirmations" per design D3; verify: `grep -c "already-confirmed\|Withheld or declined\|confirmations\|second consequence" skills/ptp-backlog-continue/SKILL.md` prints 0. [prose-exempt: outer session running /ptp:backlog-continue]
- [x] 3.2 `skills/ptp-run-at-model/SKILL.md` bullet "**Known before the work starts**": drop its archive examples and "This is the path for the archive-family commands.", add "No archive-family command has such a confirmation."; `commands/apply.md`: "only on explicit confirmation" becomes "through `/ptp:archive`"; verify: `grep -c "archive's review-clean\|explicit confirmation"` prints 0 in each file. [prose-exempt: run-at-model callers and the apply outer session]

## 4. Spec deltas

- [x] 4.1 Compare this change's `specs/` with 0096_01's deltas, active or under `openspec/changes/archive/`; where both modify one requirement (the closing step and the run-at-model outer-session rule), copy 0096_01's changed lines into this delta per design D5; verify: `npx -y openspec validate 0096_02_archive-per-change-confirmations-removed --strict` passes. [prose-exempt: openspec archive spec sync]

## 5. Release

- [x] 5.1 `README.md` rows per design D6: the `/ptp:archive` row, both combined-command rows, and the `/ptp:backlog-continue` row; verify: `grep -c "no open Critical/High" README.md` prints 0 and `grep -c "asking no confirmation question" README.md` prints 2.
- [x] 5.2 `.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` from `0.27.4` to `0.28.0`; add the design-D6 `0.28.0` changelog row above the top row; verify: `node -e` asserts both versions equal `0.28.0` and `grep -c '\*\*0.28.0\*\*' README.md` prints 1.

## 6. Verification

- [x] 6.1 Verifies `commands/`, `skills/`, `README.md` and the manifests: `npx -y openspec validate 0096_02_archive-per-change-confirmations-removed --strict` passes; `node scripts/ptp-test.js 0096_02_archive-per-change-confirmations-removed` fails only on pre-existing `prompt-budgets` violations naming no edited file; `grep -rn "confirm-action\|Interactive confirmations stay outer\|Review-clean confirmation\|review-clean confirmation\*\*" commands skills` prints nothing.
