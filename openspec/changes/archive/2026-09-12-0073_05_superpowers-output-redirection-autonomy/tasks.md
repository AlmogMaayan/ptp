# Tasks — superpowers output redirection + autonomy

> Precondition: `0073_04` has landed its restored `superpowers:<x>` branch lines (each marked
> `tdd-plugin=superpowers`) at the sites in its per-file map. Every task below **extends** those
> existing arms; it adds no new `superpowers:` invocation token.

## 1. Brainstorm-producing writing arms → change-folder brainstorm.md

- [x] 1.1 In `commands/brainstorm.md`, append the **path-override** clause (marker
  `superpowers-output-override`) to the restored `superpowers:brainstorming` persist step, naming target
  `<workspace root>/openspec/changes/<change-id>/brainstorm.md`, citing `ptp-run-at-model` part (g),
  forbidding `docs/superpowers`/`docs/plans`, and suppressing commit + approval gate.
  `[prose-exempt: brainstorm runner]`; verify:
  `grep -c "superpowers-output-override" commands/brainstorm.md` == 1 **and**
  `grep -c "part (g)" commands/brainstorm.md` ≥ 1 **and** the marked line references
  `openspec/changes/<change-id>/brainstorm.md`.
- [x] 1.2 In `commands/brainstorm-full.md`, append the path-override clause to the restored
  `superpowers:brainstorming` persist step (target `<workspace root>/openspec/changes/<change-id>/brainstorm.md`).
  `[prose-exempt: brainstorm-full runner]`; verify:
  `grep -c "superpowers-output-override" commands/brainstorm-full.md` == 1.
- [x] 1.3 In `commands/plan-multiple.md`, append the path-override clause to the restored
  `superpowers:brainstorming` persist step (target `<workspace root>/openspec/changes/<change-id>/brainstorm.md`).
  `[prose-exempt: plan-multiple runner]`; verify:
  `grep -c "superpowers-output-override" commands/plan-multiple.md` == 1.
- [x] 1.4 In `skills/ptp-brainstorm-full/SKILL.md`, append the path-override clause to the restored
  `superpowers:brainstorming` persist step (same change-folder target). `[prose-exempt: ptp-brainstorm-full caller]`;
  verify: `grep -c "superpowers-output-override" skills/ptp-brainstorm-full/SKILL.md` == 1.

## 2. Brainstorm-only arm → openspec/brainstorms/

- [x] 2.1 In `commands/brainstorm-only.md`, append the path-override clause to the restored
  `superpowers:brainstorming` persist step, target
  `<workspace root>/openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md`. `[prose-exempt: brainstorm-only runner]`;
  verify: `grep -c "superpowers-output-override" commands/brainstorm-only.md` == 1 **and** the marked line
  references `openspec/brainstorms/`.

## 3. Plan command (brainstorming + writing-plans)

- [x] 3.1 In `commands/plan.md`, append the path-override clause twice: to the `superpowers:brainstorming`
  persist step (target change-folder `brainstorm.md`) and to the `superpowers:writing-plans` arm (output
  consumed into `tasks.md`, never `docs/superpowers/plans`), both with commit + gate suppression. See
  design.md for exact wording. `[prose-exempt: plan runner]`; verify:
  `grep -c "superpowers-output-override" commands/plan.md` == 2, one clause naming `tasks.md`, one naming
  `brainstorm.md`.

## 4. Analyze / systematic-debugging (autonomy-only)

- [x] 4.1 In `commands/analyze.md`, append the **autonomy-only** clause (marker
  `superpowers-output-override`) to the restored `superpowers:systematic-debugging` arm — analysis stays
  in the `ptp-analyze`-governed change-folder doc, never `docs/superpowers`; suppress commit + approval
  gate. `[prose-exempt: analyze runner]`; verify:
  `grep -c "superpowers-output-override" commands/analyze.md` == 1.
- [x] 4.2 In `skills/ptp-analyze/SKILL.md`, append the autonomy-only clause to the restored
  `superpowers:systematic-debugging` arm (same posture). `[prose-exempt: ptp-analyze caller]`; verify:
  `grep -c "superpowers-output-override" skills/ptp-analyze/SKILL.md` == 1.

## 5. Autonomy line present at every clause site

- [x] 5.1 Confirm every `superpowers-output-override` clause carries commit + approval-gate suppression,
  and the total marker count across the 8 edited files is 9 (brainstorm/brainstorm-full/plan-multiple/
  ptp-brainstorm-full/brainstorm-only/analyze/ptp-analyze ×1, plan ×2). verify:
  `grep -rc "superpowers-output-override" <the 8 files>` sums to 9, and each clause contains a
  `git commit`/`git add` phrase and an `approval gate` phrase.

## 6. Whole-change gate (no regression to 0073_04, no new token, validate)

- [x] 6.1 Confirm this slice introduced **no new bare `superpowers:` invocation token** and the
  `0073_04` conditional-invocation gate still holds: repo-wide
  `grep -rno "superpowers:[a-z-]*" commands agents skills` (excluding `superpowers:using-superpowers`)
  count is unchanged from `0073_04` (== 36) and every such token still sits on a `tdd-plugin=superpowers`
  marked line.
- [x] 6.2 `node scripts/ptp-skill-behavior-tests.js` passes (the seven replacement skills are untouched;
  none of the 8 edited files is one of them).
- [x] 6.3 `npx -y openspec validate 0073_05_superpowers-output-redirection-autonomy --strict` exits 0.
- [x] 6.4 `node scripts/ptp-compact-lint.js --assume-contract=ptp-compact --workspace E:\git\AlmogMaayan\ptp --change 0073_05_superpowers-output-redirection-autonomy` reports no violations.
