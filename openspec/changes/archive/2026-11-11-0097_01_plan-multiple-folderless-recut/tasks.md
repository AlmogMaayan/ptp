## 1. Command

- [x] 1.1 `commands/plan-multiple.md:38`: "three ways" becomes "four ways"; between the existing-folder and fresh-request readings insert a **folderless re-cut**: a full story id (path not `00`) naming no active folder and no archived change, whose epic has an active `XXXX_00_*` container; verify: `grep -cF "folderless re-cut" commands/plan-multiple.md` prints at least 1. [prose-exempt: plan-multiple outer session]
- [x] 1.2 Same file: argument hint (:3) and the re-cut row's "Selected by" cell (:60) add "or a folderless story id under an active container"; the table keeps three modes (:54); verify: `grep -cF "folderless story id under an active container" commands/plan-multiple.md` prints at least 2. [prose-exempt: plan-multiple outer session]
- [x] 1.3 Same file step 1 (:95-97): after the container-mode bullet add a `**Folderless re-cut:**` bullet: read the container's `prompt.md`, `brainstorm.md` and `analysis.md` in place; with no `tasks.md` or `proposal.md` the "implementation already started" check passes; nothing in the container is modified; verify: `grep -cF "**Folderless re-cut:**" commands/plan-multiple.md` prints 1. [prose-exempt: plan-multiple outer session]
- [x] 1.4 Same file: step 4 re-cut bullet (:173) and the hard rule at :337 each add "a folderless re-cut moves and deletes nothing"; the member-prompt container bullet (:300) adds "or a folderless re-cut"; verify: `grep -cF` over `commands/plan-multiple.md` prints at least 2 and 1 respectively. [prose-exempt: plan-multiple outer and beat-2 sessions]
- [x] 1.5 Same file step-6 re-cut bullet (:329): a folderless parent is named "folderless, with nothing moved", the container untouched; verify: `grep -cF "folderless, with nothing moved" commands/plan-multiple.md` prints 1. [prose-exempt: plan-multiple outer session]

## 2. Docs and release

- [x] 2.1 `README.md:181-182` "Planning from a container" bullet: add that such a story's `NEEDS SPLIT` leaves no folder and `/ptp:plan-multiple <story-id>` still re-cuts it from the container; verify: `grep -cF "/ptp:plan-multiple <story-id>" README.md` prints 1. [prose-exempt: README readers]
- [x] 2.2 `.claude-plugin/plugin.json:4` and `.claude-plugin/marketplace.json:11`: `0.28.1` to `0.29.0`; add a `**0.29.0**` changelog row above `**0.28.1**` (README.md:375), tagged `0097_01`; verify: `node -e` asserts both versions equal `0.29.0`, `grep -cF "**0.29.0**" README.md` prints 1. [prose-exempt: plugin installer and changelog readers]

## 3. Verification

- [x] 3.1 `npx -y openspec validate 0097_01_plan-multiple-folderless-recut --strict` passes; `node scripts/ptp-test.js 0097_01_plan-multiple-folderless-recut` fails only on the 8 pre-existing `prompt-budgets` violations, none naming `commands/plan-multiple.md`; `grep -n "four ways" commands/plan-multiple.md` shows container, existing folder, folderless re-cut, fresh request in that order on one line.
