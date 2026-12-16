## 1. Delete the PRD surface

- [x] 1.1 Delete `commands/{prd,prd-full,review-prd,review-prd-full,codex-review-prd,codex-review-prd-loop}.md` and `skills/{ptp-prd,ptp-prd-full,ptp-review-prd,ptp-review-prd-full}/`; delete their six rows in `skills/ptp/SKILL.md` (lines 37-38, 53-54, 67-68); verify: `ls commands skills | grep -ci prd` prints 0 and `grep -ci prd skills/ptp/SKILL.md` prints 0. [prose-exempt: ptp router]

## 2. Skills and commands

- [x] 2.1 `skills/ptp-change-selector/SKILL.md`: drop `/ptp:prd` from the §4 producer list and usage bullets, the §4b rule-1 `prd.md` anchoring, and the §5 Role A list and limited/hybrid free-text producer bullet, keeping hybrid wording generic; verify: `grep -ci prd skills/ptp-change-selector/SKILL.md` prints 0. [prose-exempt: change-selector producers and consumers]
- [x] 2.2 `skills/ptp-artifact-contract/SKILL.md`: delete the `prd.md` row (line 40), change "Nine rows" to "Eight rows", drop `prd.md` from lines 22 and 133; verify: `grep -ci prd` on it prints 0 and `grep -c 'Eight rows'` prints 1. [prose-exempt: ptp artifact writers and readers]
- [x] 2.3 `skills/ptp-branch-guard/SKILL.md` (lines 16, 20) and `skills/ptp-codex-mode/SKILL.md` (lines 25-28, 150, 341-342, 370, 410): remove every PRD command, skill and family entry; verify: `grep -ci prd` on both prints 0. [prose-exempt: guarded and Codex-gated steps]
- [x] 2.4 `skills/ptp-review-loop/SKILL.md`, `references/{bounded-review,review-cycle-tally,stable-finding-key}.md` and `commands/status.md` (line 189): remove the `prd` kind and fix its counts per `design.md`; verify: `grep -rci prd skills/ptp-review-loop` totals 0 and `grep -rniE 'four (review |loop )?kinds|all four|six-kind|six kinds|nine loop' skills/ptp-review-loop commands/status.md` prints nothing. [prose-exempt: review-loop callers]
- [x] 2.5 `skills/ptp-run-at-model/SKILL.md` (lines 36, 129, 133, 344-348, 429) and `references/{codex-model-token,family-default-target}.md`: remove every PRD command and skill name, including the prd-full `model:` override caller; verify: `grep -rci prd skills/ptp-run-at-model` totals 0. [prose-exempt: run-at-model callers]
- [x] 2.6 Remove the PRD mentions in `skills/ptp-full/SKILL.md` (lines 77, 96, 216), `ptp-brainstorm-full` (37), `ptp-prompt-write` (17-18), `ptp-skill-contract` (39), `ptp-telemetry/references/3-the-ledger-record.md` (74), `ptp-telemetry-report` (482); verify: `grep -ci prd` on each prints 0. [prose-exempt: those skills' readers]
- [x] 2.7 `commands/plan.md` (line 165) and `commands/plan-multiple.md` (lines 170, 324, 334): drop `prd.md` from the re-cut move rule, keeping move-before-delete for `brainstorm.md` and `analysis.md`; verify: `grep -ci prd` on both prints 0. [prose-exempt: plan and plan-multiple runs]

## 3. Scripts

- [x] 3.1 `scripts/ptp-single-pass-role-tests.js`: delete the `prd` and `codex-review-prd-cmd` cases and the header line; verify: `node scripts/ptp-single-pass-role-tests.js` prints `OK: 9 case(s) hold`.
- [x] 3.2 `scripts/check-prompt-budgets.js`: delete `'PRD'` from `ACRONYM_ALLOWLIST` and the `commands/codex-review-prd.md` exemption; verify: `node scripts/check-prompt-budgets.js --self-test` prints `44/44`, and the full run prints no line containing `prd` or `no such command`.
- [x] 3.3 `scripts/ptp-compact-lint.js`: delete the `'prd.md': 1200` entry and the `prd.md` comment clause, leaving `SOFT_BUDGETS` empty; verify: `grep -ci prd` prints 0 and `node scripts/ptp-compact-lint.js --workspace . --change 0083_01_remove-prd-surface --assume-contract=ptp-compact` reports no `BUDGET_OVERRUN`.

## 4. README

- [x] 4.1 `README.md`: delete prerequisite row 2 and renumber; delete the prd-taskmaster sentence (line 20, keep the Codex one); drop PRD commands from the `model:`/`codex-model:` rows, the "PRD (optional, upstream)" section, four skill names, and routing lines 358 and 370; verify: `grep -niI prd README.md | grep -v ':| \*\*0\.'` prints nothing. [prose-exempt: README readers]

## 5. Specs (gitignored, hand edits)

- [x] 5.1 Hand-retire (delete) `openspec/specs/{prd-authoring,prd-location,review-prd}/` per `design.md`; delete `openspec/changes/0083_01_epic-container-remove-prd/` only if `ls -A` shows it empty; verify: `test ! -e` holds for all four paths. [prose-exempt: openspec archive]
- [x] 5.2 Hand-sweep PRD wording out of the other 15 main specs per `design.md`, never touching the three REMOVED-target blocks; verify: `grep -rliI prd openspec/specs` lists only `change-selector` and `run-at-model`, and each remaining hit sits inside a REMOVED-target block. [prose-exempt: spec readers]

## 6. Verification

- [x] 6.1 Final check: `grep -rliI prd commands skills scripts agents workflows` prints nothing; `node scripts/ptp-skill-behavior-tests.js` exits 0; `npx -y openspec validate 0083_01_remove-prd-surface --strict` passes.
