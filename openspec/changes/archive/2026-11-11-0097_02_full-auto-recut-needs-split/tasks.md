## 1. Owner skill

- [x] 1.1 `skills/ptp-full/SKILL.md` step 1 (:107): replace the `NEEDS SPLIT` STOP with the planner trigger: before step 2, re-cut each `NEEDS SPLIT` slice in ascending id order via *Auto re-cut*; a stopped lineage STOPs before step 2 with today's report plus the stop reason; verify: `grep -cF "planner trigger"` prints at least 3. [prose-exempt: Phase A orchestrator]
- [x] 1.2 Same file :121-152: retitle the block *Auto re-cut* with two triggers (planner always on, budget keyed); pass the `parallel` posture; adopt reported dependencies; a `NEEDS SPLIT` child is re-cut again; a successful planner fallback keeps its id (:210 too); delete the immediate-cap sentence; verify: `grep -cF "immediately hitting"` prints 0. [prose-exempt: Phase A orchestrator]
- [x] 1.3 Same file :154-195: both caps count re-cuts by either trigger ("a depth-2 slice needing another re-cut"); add the no-id-twice rule and design's *Folderless guard* before invoking; the serial decision rule covers both triggers; verify: `grep -cF "re-cut twice"` prints at least 1 and `grep -cF "halting on budget again"` prints 0. [prose-exempt: Phase A orchestrator]
- [x] 1.4 Same file: *Precondition* (:52-55) says the key never governs the planner trigger; the *Auto re-cut slices* bullet (:246-253) names the trigger, on every STOP report; hard rules :265 and :267 match; verify: `grep -cF "never for a slice's own"` prints 0 and `grep -cF "trigger that fired"` prints at least 1. [prose-exempt: Phase A orchestrator]

## 2. Consumers and release

- [x] 2.1 `skills/ptp-backlog-run/SKILL.md:256-259`: the non-converged example becomes a `NEEDS SPLIT` slice left standing because its re-cut lineage stopped; verify: `grep -cF "left standing" skills/ptp-backlog-run/SKILL.md` prints 1. [prose-exempt: backlog runner]
- [x] 2.2 `README.md` `/ptp:full` and `/ptp:full-plan` rows (:197-198): add that a slice whose planner returns `NEEDS SPLIT` is re-cut automatically under the existing caps; verify: `grep -cF "re-cut automatically" README.md` prints at least 2. [prose-exempt: README command-table readers]
- [x] 2.3 `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`: `0.29.0` (set by `0097_01`) to `0.30.0`; add a `**0.30.0**` README changelog row above `0.29.0`, tagged `0097_02`; verify: `node -e` asserts both versions equal `0.30.0`, and `grep -cF "**0.30.0**" README.md` prints 1. [prose-exempt: plugin installer and changelog readers]

## 3. Verification

- [x] 3.1 `npx -y openspec validate 0097_02_full-auto-recut-needs-split --strict` passes; `node scripts/ptp-test.js 0097_02_full-auto-recut-needs-split` fails only on the 8 pre-existing `prompt-budgets` violations; `grep -rnF "immediately hitting" skills commands` prints nothing.
