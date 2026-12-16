## 1. Plan and brainstorm commands

- [x] 1.1 In `commands/plan.md`, restore the 7 removed tokens (brainstorming ×4, writing-plans ×3) as
  directive-gated branches keyed on the spawn-prompt `tdd-plugin=superpowers` directive, each arm's
  line carrying the marker. `[prose-exempt: /ptp:plan runner]`; verify:
  `grep -c "tdd-plugin=superpowers" commands/plan.md` ≥ 7 and every `superpowers:` line also matches the marker.
- [x] 1.2 In `commands/brainstorm.md` (3), `commands/brainstorm-only.md` (3),
  `commands/brainstorm-full.md` (1), `commands/plan-multiple.md` (2), restore the 9 `brainstorming`
  tokens as marked directive-gated branches. `[prose-exempt: brainstorm/plan-multiple runners]`;
  verify: `grep -rno "superpowers:brainstorming" <these 4 files> | wc -l` == 9, each line also matching `tdd-plugin=superpowers`.

## 2. Apply and review agents

- [x] 2.1 In `agents/ptp-apply.md`, restore `test-driven-development` and
  `verification-before-completion` as branches keyed on the carried directive line (the agent cannot
  read config). `[prose-exempt: ptp-apply agent]`; verify:
  `grep -c "tdd-plugin=superpowers" agents/ptp-apply.md` ≥ 2 with both `superpowers:` tokens on marked lines.
- [x] 2.2 In `agents/ptp-review.md`, restore `requesting-code-review` and `receiving-code-review` as
  directive-line-keyed branches. `[prose-exempt: ptp-review agent]`; verify:
  `grep -c "tdd-plugin=superpowers" agents/ptp-review.md` ≥ 2 with both tokens on marked lines.

## 3. Review command family

- [x] 3.1 In `commands/review-fix.md` (1), `commands/review-full.md` (2), `commands/review-loop.md` (1),
  `commands/review-plan-full.md` (1), restore the 5 `receiving-code-review` tokens as marked branches.
  `[prose-exempt: review runners]`; verify:
  `grep -rno "superpowers:receiving-code-review" <these 4 files> | wc -l` == 5, each line matching the marker.
- [x] 3.2 In `commands/codex-review-loop.md`, `commands/codex-review-plan-loop.md`,
  `commands/codex-review-prd-loop.md`, restore the 3 `receiving-code-review` tokens as marked branches.
  `[prose-exempt: codex-review loop runners]`; verify:
  `grep -rno "superpowers:receiving-code-review" <these 3 files> | wc -l` == 3, each line matching the marker.
- [x] 3.3 In `skills/ptp-review-loop/SKILL.md`, restore `requesting-code-review` and
  `receiving-code-review` ×2 (3 tokens) as marked directive-gated branches. `[prose-exempt:
  ptp-review-loop caller]`; verify: `grep -no "superpowers:re[a-z-]*" skills/ptp-review-loop/SKILL.md | wc -l` == 3, each line matching the marker.

## 4. Brainstorm-full and analyze callers

- [x] 4.1 In `skills/ptp-brainstorm-full/SKILL.md`, restore the 2 `brainstorming` tokens as marked
  directive-gated branches. `[prose-exempt: ptp-brainstorm-full caller]`; verify:
  `grep -no "superpowers:brainstorming" skills/ptp-brainstorm-full/SKILL.md | wc -l` == 2, each line matching `tdd-plugin=superpowers`.
- [x] 4.2 In `commands/analyze.md` (1) and `skills/ptp-analyze/SKILL.md` (2), restore the 3
  `systematic-debugging` tokens as marked directive-gated branches. `[prose-exempt: analyze runner + caller]`;
  verify: `grep -rno "superpowers:systematic-debugging" commands/analyze.md skills/ptp-analyze/SKILL.md | wc -l` == 3, each line matching the marker.

## 5. Whole-change gate

- [x] 5.1 Confirm the `superpowers-migration` "No active runtime surface invokes a Superpowers skill"
  requirement's conditional invocation gate holds: all 36 restored tokens marked, the seven replacement
  skills untouched. verify: repo-wide `grep -rno "superpowers:[a-z-]*" commands agents skills` restored
  tokens (excluding `superpowers:using-superpowers`) == 36, each on a `tdd-plugin=superpowers` line;
  `node scripts/ptp-skill-behavior-tests.js` passes; `npx -y openspec validate 0073_04_restore-superpowers-call-sites --strict` exits 0.
