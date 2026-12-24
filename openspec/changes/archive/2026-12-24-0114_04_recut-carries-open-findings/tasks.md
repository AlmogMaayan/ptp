`SKILL` is `skills/ptp-full/SKILL.md`.  `TESTS` is `scripts/ptp-apply-role-tests.js`.

## 1. Tests first

- [x] 1.1 In `TESTS`, add four `requires` assertions on `SKILL`, with patterns `open review findings input`, `copy of the parent's list`, `Open findings: unknown` and `Second reviewer never ran: Phase 1 halted`; verify: `node scripts/ptp-apply-role-tests.js` fails and names all four.

## 2. Hand-over

- [x] 2.1 Confirm `0114_03` is applied, then copy `SKILL` to a temporary file outside the repository; verify: `grep -ci "open review findings input" commands/plan-multiple.md` prints at least 1, else stop as blocked, and the copy exists. [prose-exempt: apply agent]
- [x] 2.2 In `SKILL` *Auto re-cut*, after the paragraph starting "Invoke `/ptp:plan-multiple <that-slice-id>`", add one paragraph with the first four decisions and the invariants of `design.md`, naming the input as that command does; verify: the first two 1.1 assertions pass.
- [x] 2.3 In `SKILL`'s "If it splits" bullet, say each child starts with a copy of the parent's list; verify: `grep -c "copy of the parent's list" skills/ptp-full/SKILL.md` prints at least 2. [prose-exempt: ptp-full outer session]

## 3. Report

- [x] 3.1 In `SKILL` *Terminal report*, add `design.md`'s report lines to the *Auto re-cut slices* bullet, failed re-cuts included; verify: the last two 1.1 assertions pass.
- [x] 3.2 In the *Plan-convergence STOP* bullet, print the same lines for every budget-halted slice by pointing to the *Auto re-cut slices* bullet, without the `Also passed` line; verify: `grep "Plan-convergence STOP" -A4 skills/ptp-full/SKILL.md` shows `Open findings`. [prose-exempt: ptp-full outer session]

## 4. Release

- [x] 4.1 Bump the patch version from its current value in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and add a top README changelog row tagged `0114_04`; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: installer and changelog readers]

## 5. Verification

- [x] 5.1 Verify: `npx -y openspec validate 0114_04_recut-carries-open-findings --strict` passes, `node scripts/ptp-test.js 0114_04_recut-carries-open-findings` exits 0, and a diff of `SKILL` against the 2.1 copy changes no line of *Recursion safety* or *Phase 0*.
